/**
 * Sync production Turso (READ-ONLY) into the local dev libSQL server (`sqld`).
 *
 * Usage:
 *   bun run db:sync:dev
 *
 * Env vars:
 *   PROD_TURSO_DATABASE_URL  (defaults to TURSO_DATABASE_URL from .env.local)
 *   PROD_TURSO_AUTH_TOKEN    (defaults to TURSO_AUTH_TOKEN from .env.local)
 *   DEV_DATABASE_URL         (defaults to http://127.0.0.1:8080)
 */
import { createClient, type Client } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { migrate } from 'drizzle-orm/libsql/migrator';
import { defaultDevDatabaseUrl, isLocalDatabaseUrl } from './dev-database';

function normalizeWebUrl(raw: string): string {
  return raw.trim().replace(/^turso:\/\//i, 'https://').replace(/^libsql:\/\//i, 'https://');
}

function assertLocalDevTarget(url: string): void {
  if (!isLocalDatabaseUrl(url)) {
    throw new Error(
      `Refusing to write to non-local DEV_DATABASE_URL "${url}". Allowed: localhost, 127.0.0.1, sqld, or file:.`,
    );
  }
}

async function listUserTablesTopologically(client: Client): Promise<string[]> {
  const result = await client.execute(`
    SELECT name FROM sqlite_master
    WHERE type = 'table'
      AND name NOT LIKE 'sqlite_%'
      AND name NOT LIKE '__turso%'
      AND name NOT LIKE '_litestream%'
      AND name NOT LIKE 'libsql_%'
    ORDER BY name
  `);
  const tables = result.rows.map((row) => String(row.name));
  const tableSet = new Set(tables);
  const deps = new Map<string, Set<string>>();

  for (const table of tables) {
    const quoted = `"${table.replace(/"/g, '""')}"`;
    const fks = await client.execute(`PRAGMA foreign_key_list(${quoted})`);
    const parents = new Set<string>();
    for (const fk of fks.rows) {
      const parent = String(fk.table);
      if (parent !== table && tableSet.has(parent)) parents.add(parent);
    }
    deps.set(table, parents);
  }

  const ordered: string[] = [];
  const visited = new Set<string>();
  function visit(t: string) {
    if (visited.has(t)) return;
    visited.add(t);
    for (const parent of deps.get(t) ?? []) visit(parent);
    ordered.push(t);
  }
  for (const t of tables) visit(t);
  return ordered;
}

async function main() {
  const rawProdUrl = process.env.PROD_TURSO_DATABASE_URL ?? process.env.TURSO_DATABASE_URL;
  const prodToken = process.env.PROD_TURSO_AUTH_TOKEN ?? process.env.TURSO_AUTH_TOKEN;
  const devUrl = process.env.DEV_DATABASE_URL ?? defaultDevDatabaseUrl;

  if (!rawProdUrl) {
    throw new Error('Missing PROD_TURSO_DATABASE_URL (or TURSO_DATABASE_URL in .env.local).');
  }
  const prodUrl = normalizeWebUrl(rawProdUrl);
  assertLocalDevTarget(devUrl);

  if (prodUrl === normalizeWebUrl(devUrl)) {
    throw new Error('Source (prod) and target (dev) database URLs must be different.');
  }

  console.log(`Direction:         PROD -> DEV (read-only on prod)`);
  console.log(`Reading from prod: ${new URL(prodUrl).host}`);
  console.log(`Writing to dev:    ${devUrl}`);

  const prod = createClient({ url: prodUrl, authToken: prodToken });
  const dev = createClient({ url: devUrl });

  try {
    // Copy exact table/index/trigger DDL from prod instead of replaying historical
    // migrations (some older migrations use CREATE TEMP TABLE which sqld rejects).
    const ddl = await prod.execute(`
      SELECT type, name, sql FROM sqlite_master
      WHERE sql IS NOT NULL
        AND name NOT LIKE 'sqlite_%'
        AND name NOT LIKE '__turso%'
        AND name NOT LIKE '_litestream%'
        AND name NOT LIKE 'libsql_%'
      ORDER BY CASE type
        WHEN 'table' THEN 0
        WHEN 'index' THEN 1
        WHEN 'trigger' THEN 2
        ELSE 3
      END, name
    `);

    const tablesToSync = await listUserTablesTopologically(prod);
    if (tablesToSync.length === 0) {
      throw new Error('No user tables found in prod database.');
    }

    // Drop triggers first, then child tables before parent tables (sqld keeps foreign_keys ON).
    const existingDevTables = await listUserTablesTopologically(dev);
    const dropStatements: string[] = [];
    for (const row of ddl.rows) {
      if (row.type === 'trigger') {
        dropStatements.push(`DROP TRIGGER IF EXISTS "${String(row.name).replace(/"/g, '""')}"`);
      }
    }
    for (const table of [...existingDevTables].reverse()) {
      dropStatements.push(`DROP TABLE IF EXISTS "${table.replace(/"/g, '""')}"`);
    }
    for (const table of [...tablesToSync].reverse()) {
      dropStatements.push(`DROP TABLE IF EXISTS "${table.replace(/"/g, '""')}"`);
    }
    if (dropStatements.length > 0) {
      await dev.batch(dropStatements, 'write');
    }

    const ddlByTable = new Map<string, string>();
    for (const row of ddl.rows) {
      if (row.type === 'table') ddlByTable.set(String(row.name), String(row.sql));
    }
    for (const table of tablesToSync) {
      const sql = ddlByTable.get(table);
      if (sql) await dev.execute(sql);
    }
    for (const row of ddl.rows) {
      if (row.type === 'index') {
        await dev.execute(String(row.sql));
      }
    }

    async function readProdWithRetry(sql: string, args?: (string | number | null)[]) {
      let lastErr: unknown;
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          return await prod.execute(args ? { sql, args } : sql);
        } catch (err) {
          lastErr = err;
          if (attempt < 3) await new Promise((r) => setTimeout(r, attempt * 400));
        }
      }
      throw lastErr;
    }

    for (const table of tablesToSync) {
      const quoted = `"${table.replace(/"/g, '""')}"`;
      const countRes = await readProdWithRetry(`SELECT count(*) AS n FROM ${quoted}`);
      const total = Number(countRes.rows[0]?.n ?? 0);
      let loaded = 0;
      let skippedOrphans = 0;

      const pageSize = 50;
      for (let offset = 0; offset < total; offset += pageSize) {
        const { columns, rows } = await readProdWithRetry(
          `SELECT * FROM ${quoted} LIMIT ? OFFSET ?`,
          [pageSize, offset],
        );
        if (rows.length === 0 || columns.length === 0) break;

        const colList = columns.map((c) => `"${c.replace(/"/g, '""')}"`).join(', ');
        const placeholders = columns.map(() => '?').join(', ');
        const insertSql = `INSERT INTO ${quoted} (${colList}) VALUES (${placeholders})`;

        try {
          await dev.batch(
            rows.map((row) => ({
              sql: insertSql,
              args: columns.map((_, idx) => row[idx] ?? null),
            })),
            'write',
          );
        } catch (err) {
          if (!(err instanceof Error) || !err.message.includes('FOREIGN KEY constraint failed')) {
            throw err;
          }
          for (const row of rows) {
            try {
              await dev.execute({
                sql: insertSql,
                args: columns.map((_, idx) => row[idx] ?? null),
              });
            } catch (rowErr) {
              if (rowErr instanceof Error && rowErr.message.includes('FOREIGN KEY constraint failed')) {
                skippedOrphans++;
                continue;
              }
              throw rowErr;
            }
          }
        }
        loaded += rows.length;
      }
      if (skippedOrphans > 0) {
        console.warn(`  ! ${table}: skipped ${skippedOrphans} orphan row(s) failing FK check in prod`);
      }

      console.log(`  ${table}: ${loaded - skippedOrphans} rows`);
    }

    // Restore triggers after data load so insert triggers don't duplicate/fail.
    for (const row of ddl.rows) {
      if (row.type === 'trigger') {
        await dev.execute(String(row.sql));
      }
    }

    // The snapshot includes Drizzle's journal. Apply only migrations newer than the snapshot.
    console.log('Applying pending migrations to the local copy...');
    await migrate(drizzle(dev), { migrationsFolder: './drizzle' });
    console.log(`\nDone. Synced ${tablesToSync.length} tables into ${devUrl}.`);
  } finally {
    prod.close();
    dev.close();
  }
}

await main();
