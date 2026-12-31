import { desc, eq, inArray, sql } from 'drizzle-orm';
import type { getDb } from '#lib/server/db';
import { notFoundHits, redirects } from '#lib/server/db/schema';

type DbInstance = Awaited<ReturnType<typeof getDb>>;

export type RedirectStatusCode = 301 | 410;

export const MAX_NOT_FOUND_HITS = 500;

const PROBE_OR_ASSET_RE =
  /(\.(?:php|env|asp|aspx|jsp|cgi|sql|bak|log|ini|yml|yaml|toml|conf|css|js|mjs|cjs|map|png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|eot|otf|xml|txt|json|pdf|zip|gz|tar)$)|(^\/(?:wp-|xmlrpc|cgi-bin|\.git|\.env|\.well-known|phpmyadmin|vendor\/|node_modules\/))/i;

/**
 * Normalize an internal URL path (no query/hash, leading '/', no trailing slash except '/').
 * Returns null for empty, external, or protocol-relative inputs.
 */
export function normalizePath(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return null;
  if (trimmed.startsWith('//')) return null;

  const withoutQuery = trimmed.split(/[?#]/, 1)[0] ?? '';
  if (!withoutQuery) return null;

  const withLeadingSlash = withoutQuery.startsWith('/') ? withoutQuery : `/${withoutQuery}`;
  const collapsed = withLeadingSlash.replace(/\/{2,}/g, '/');
  const normalized = collapsed.length > 1 ? collapsed.replace(/\/+$/, '') : '/';
  if (normalized.startsWith('//')) return null;
  return normalized.toLowerCase();
}

export function isProbeOrAssetPath(path: string): boolean {
  return PROBE_OR_ASSET_RE.test(path);
}

function sanitizeReferrer(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    return `${parsed.origin}${parsed.pathname}`.slice(0, 200);
  } catch {
    return trimmed.slice(0, 200);
  }
}

export interface UpsertRedirectInput {
  sourcePath: string;
  targetPath?: string | null;
  statusCode?: RedirectStatusCode;
  reason?: string | null;
}

export interface RedirectRow {
  sourcePath: string;
  targetPath: string | null;
  statusCode: number;
  reason: string | null;
  hitCount: number;
  createdAt: number;
  updatedAt: number;
}

export interface NotFoundHitRow {
  path: string;
  hitCount: number;
  lastSeenAt: number;
  sampleReferrer: string | null;
}

/**
 * Insert or update a redirect, flattening any existing chains (`* -> sourcePath` becomes `* -> targetPath`)
 * and removing self-loops so every redirect stays 1 hop forever.
 */
export async function upsertRedirect(db: DbInstance, input: UpsertRedirectInput): Promise<RedirectRow> {
  const sourcePath = normalizePath(input.sourcePath);
  if (!sourcePath) throw new Error('Invalid source path.');

  const statusCode: RedirectStatusCode = input.statusCode === 410 ? 410 : 301;
  const targetPath = statusCode === 301 ? normalizePath(input.targetPath ?? '') : null;

  if (statusCode === 301) {
    if (!targetPath) throw new Error('A valid internal target path is required for 301 redirects.');
    if (targetPath === sourcePath) throw new Error('Source and target paths cannot be the same.');
  }

  const now = Date.now();
  const reason = input.reason?.trim() || null;

  if (statusCode === 301 && targetPath) {
    // Flatten chains: any row currently pointing to sourcePath now points directly to targetPath
    await db
      .update(redirects)
      .set({ targetPath, updatedAt: now })
      .where(eq(redirects.targetPath, sourcePath));
    // Remove self-loops if flattening turned `targetPath -> sourcePath` into `targetPath -> targetPath`
    await db
      .delete(redirects)
      .where(sql`${redirects.sourcePath} = ${redirects.targetPath} AND ${redirects.statusCode} = 301`);
  }

  await db
    .insert(redirects)
    .values({
      sourcePath,
      targetPath,
      statusCode,
      reason,
      hitCount: 0,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: redirects.sourcePath,
      set: { targetPath, statusCode, reason, updatedAt: now },
    });

  // Clear matching 404 hit now that it has a rule
  await db.delete(notFoundHits).where(eq(notFoundHits.path, sourcePath));

  const [row] = await db.select().from(redirects).where(eq(redirects.sourcePath, sourcePath)).limit(1);
  return row;
}

export async function lookupRedirect(
  db: DbInstance,
  rawPath: string,
): Promise<{ sourcePath: string; targetPath: string | null; statusCode: number } | null> {
  const path = normalizePath(rawPath);
  if (!path) return null;
  const [row] = await db
    .select({
      sourcePath: redirects.sourcePath,
      targetPath: redirects.targetPath,
      statusCode: redirects.statusCode,
    })
    .from(redirects)
    .where(eq(redirects.sourcePath, path))
    .limit(1);
  return row ?? null;
}

export async function incrementRedirectHit(db: DbInstance, sourcePath: string): Promise<void> {
  await db
    .update(redirects)
    .set({ hitCount: sql`${redirects.hitCount} + 1` })
    .where(eq(redirects.sourcePath, sourcePath));
}

export async function recordNotFoundHit(
  db: DbInstance,
  rawPath: string,
  referrer?: string | null,
): Promise<boolean> {
  const path = normalizePath(rawPath);
  if (!path || isProbeOrAssetPath(path)) return false;

  const now = Date.now();
  const sampleReferrer = sanitizeReferrer(referrer);

  await db
    .insert(notFoundHits)
    .values({
      path,
      hitCount: 1,
      lastSeenAt: now,
      sampleReferrer,
    })
    .onConflictDoUpdate({
      target: notFoundHits.path,
      set: {
        hitCount: sql`${notFoundHits.hitCount} + 1`,
        lastSeenAt: now,
        ...(sampleReferrer ? { sampleReferrer: sql`COALESCE(${notFoundHits.sampleReferrer}, ${sampleReferrer})` } : {}),
      },
    });

  // Enforce bounded table size (keep highest-hit / newest rows)
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)` })
    .from(notFoundHits);
  if (count > MAX_NOT_FOUND_HITS) {
    const excess = count - MAX_NOT_FOUND_HITS;
    const toDrop = await db
      .select({ path: notFoundHits.path })
      .from(notFoundHits)
      .orderBy(notFoundHits.hitCount, notFoundHits.lastSeenAt)
      .limit(excess);
    if (toDrop.length > 0) {
      await db.delete(notFoundHits).where(inArray(notFoundHits.path, toDrop.map((r) => r.path)));
    }
  }

  return true;
}

export async function listRedirects(db: DbInstance): Promise<RedirectRow[]> {
  return db
    .select()
    .from(redirects)
    .orderBy(desc(redirects.hitCount), desc(redirects.updatedAt));
}

export async function listRedirectSourcePaths(db: DbInstance): Promise<Set<string>> {
  const rows = await db.select({ sourcePath: redirects.sourcePath }).from(redirects);
  return new Set(rows.map((r) => r.sourcePath));
}

export async function deleteRedirect(db: DbInstance, rawPath: string): Promise<void> {
  const sourcePath = normalizePath(rawPath);
  if (!sourcePath) return;
  await db.delete(redirects).where(eq(redirects.sourcePath, sourcePath));
}

export async function listNotFoundHits(db: DbInstance): Promise<NotFoundHitRow[]> {
  return db
    .select()
    .from(notFoundHits)
    .orderBy(desc(notFoundHits.hitCount), desc(notFoundHits.lastSeenAt));
}

export async function dismissNotFoundHit(db: DbInstance, rawPath: string): Promise<void> {
  const path = normalizePath(rawPath);
  if (!path) return;
  await db.delete(notFoundHits).where(eq(notFoundHits.path, path));
}
