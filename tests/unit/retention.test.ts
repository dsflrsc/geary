/// <reference types="bun" />
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { unlinkSync } from 'node:fs';
import { resolve } from 'node:path';
import { migrate } from 'drizzle-orm/libsql/migrator';
import { getDb } from '../../src/lib/server/db';
import { adminAuditLogs, contributions, editorInvites, notFoundHits } from '../../src/lib/server/db/schema';
import { pruneExpiredRetentionData } from '../../src/lib/server/retention';

const dbPath = resolve(import.meta.dir, '.tmp-retention.db');
const env = { TURSO_DATABASE_URL: `file:${dbPath}` };
const now = new Date('2026-12-28T00:00:00.000Z');

describe('Data retention pruning (ENG-COMP-001)', () => {
  beforeAll(async () => {
    const db = await getDb(env);
    await migrate(db, { migrationsFolder: resolve(import.meta.dir, '../../drizzle') });

    await db.insert(contributions).values([
      {
        id: 'old-resolved',
        type: 'correction',
        message: 'old resolved',
        status: 'resolved',
        createdAt: '2026-08-01T00:00:00.000Z',
        updatedAt: '2026-08-01T00:00:00.000Z',
      },
      {
        id: 'recent-resolved',
        type: 'correction',
        message: 'recent resolved',
        status: 'resolved',
        createdAt: '2026-11-01T00:00:00.000Z',
        updatedAt: '2026-11-01T00:00:00.000Z',
      },
      {
        id: 'old-open',
        type: 'topic',
        message: 'old open',
        status: 'new',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ]);

    await db.insert(editorInvites).values([
      {
        id: 'old-invite',
        email: 'old@example.com',
        tokenHash: 'hash-old',
        expiresAt: '2026-10-01T00:00:00.000Z',
        createdBy: 'admin',
        createdAt: '2026-09-29T00:00:00.000Z',
      },
      {
        id: 'recent-expired-invite',
        email: 'recent@example.com',
        tokenHash: 'hash-recent',
        expiresAt: '2026-12-15T00:00:00.000Z',
        createdBy: 'admin',
        createdAt: '2026-12-13T00:00:00.000Z',
      },
    ]);

    await db.insert(adminAuditLogs).values([
      {
        actorLogin: 'admin',
        action: 'update',
        entityType: 'article',
        entityId: 'old-guide',
        summary: 'old log',
        createdAt: '2025-11-01T00:00:00.000Z',
      },
      {
        actorLogin: 'admin',
        action: 'update',
        entityType: 'article',
        entityId: 'recent-guide',
        summary: 'recent log',
        createdAt: '2026-10-01T00:00:00.000Z',
      },
    ]);

    await db.insert(notFoundHits).values([
      {
        path: '/guides/expired-404',
        hitCount: 2,
        lastSeenAt: Date.parse('2026-11-01T00:00:00.000Z'),
        sampleReferrer: null,
      },
      {
        path: '/guides/recent-404',
        hitCount: 1,
        lastSeenAt: Date.parse('2026-12-20T00:00:00.000Z'),
        sampleReferrer: null,
      },
    ]);
  });

  afterAll(() => {
    for (const suffix of ['', '-wal', '-shm']) {
      try {
        unlinkSync(`${dbPath}${suffix}`);
      } catch {
        // Ignore missing temp files
      }
    }
  });

  test('dry-run reports eligible counts without deleting rows', async () => {
    const res = await pruneExpiredRetentionData(env, { now, dryRun: true });
    expect(res.dryRun).toBe(true);
    expect(res.counts).toEqual({
      resolvedContributions: 1,
      expiredInvites: 1,
      auditLogs: 1,
      notFoundHits: 1,
    });

    const db = await getDb(env);
    expect(await db.select().from(contributions)).toHaveLength(3);
    expect(await db.select().from(editorInvites)).toHaveLength(2);
    expect(await db.select().from(adminAuditLogs)).toHaveLength(2);
    expect(await db.select().from(notFoundHits)).toHaveLength(2);
  });

  test('apply deletes only expired records and preserves active/recent rows', async () => {
    const res = await pruneExpiredRetentionData(env, { now, dryRun: false });
    expect(res.dryRun).toBe(false);
    expect(res.counts).toEqual({
      resolvedContributions: 1,
      expiredInvites: 1,
      auditLogs: 1,
      notFoundHits: 1,
    });

    const db = await getDb(env);
    const remainingContribs = (await db.select().from(contributions)).map((r) => r.id).sort();
    expect(remainingContribs).toEqual(['old-open', 'recent-resolved']);

    const remainingInvites = (await db.select().from(editorInvites)).map((r) => r.id);
    expect(remainingInvites).toEqual(['recent-expired-invite']);

    const remainingAudits = (await db.select().from(adminAuditLogs)).map((r) => r.entityId);
    expect(remainingAudits).toEqual(['recent-guide']);

    const remainingNotFound = (await db.select().from(notFoundHits)).map((r) => r.path);
    expect(remainingNotFound).toEqual(['/guides/recent-404']);
  });
});
