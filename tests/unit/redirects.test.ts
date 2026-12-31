import { describe, expect, test } from 'bun:test';
import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import * as schema from '#lib/server/db/schema';
import {
  dismissNotFoundHit,
  isProbeOrAssetPath,
  listNotFoundHits,
  listRedirects,
  lookupRedirect,
  normalizePath,
  recordNotFoundHit,
  upsertRedirect,
} from '#lib/server/repositories/redirects';

async function makeDb() {
  const client = createClient({ url: ':memory:' });
  await client.execute(`
    CREATE TABLE redirects (
      source_path TEXT PRIMARY KEY,
      target_path TEXT,
      status_code INTEGER NOT NULL DEFAULT 301 CHECK (status_code IN (301, 410)),
      reason TEXT,
      hit_count INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
  `);
  await client.execute(`
    CREATE TABLE not_found_hits (
      path TEXT PRIMARY KEY,
      hit_count INTEGER NOT NULL DEFAULT 1,
      last_seen_at INTEGER NOT NULL,
      sample_referrer TEXT
    );
  `);
  return drizzle(client, { schema });
}

describe('SEOnator redirects service', () => {
  test('normalizePath cleans slashes, drops query/hash, rejects external URLs', () => {
    expect(normalizePath('/guides/old-slug/')).toBe('/guides/old-slug');
    expect(normalizePath('guides//old-slug?ref=1#top')).toBe('/guides/old-slug');
    expect(normalizePath('/')).toBe('/');
    expect(normalizePath('https://evil.example/foo')).toBeNull();
    expect(normalizePath('//evil.example/foo')).toBeNull();
    expect(normalizePath('javascript:alert(1)')).toBeNull();
    expect(normalizePath('')).toBeNull();
  });

  test('isProbeOrAssetPath filters scanners and static assets', () => {
    expect(isProbeOrAssetPath('/wp-login.php')).toBe(true);
    expect(isProbeOrAssetPath('/.env')).toBe(true);
    expect(isProbeOrAssetPath('/images/logo.png')).toBe(true);
    expect(isProbeOrAssetPath('/robots.txt')).toBe(true);
    expect(isProbeOrAssetPath('/guides/old-slug')).toBe(false);
    expect(isProbeOrAssetPath('/categories/policies')).toBe(false);
  });

  test('upsertRedirect flattens chains and removes self-loops', async () => {
    const db = await makeDb();
    await upsertRedirect(db, { sourcePath: '/a', targetPath: '/b', reason: 'rename-1' });
    await upsertRedirect(db, { sourcePath: '/b', targetPath: '/c', reason: 'rename-2' });

    const afterChain = await listRedirects(db);
    expect(afterChain.find((r) => r.sourcePath === '/a')?.targetPath).toBe('/c');
    expect(afterChain.find((r) => r.sourcePath === '/b')?.targetPath).toBe('/c');

    // Turning /c -> /a flattens /a -> /c into self-loop /a -> /a, which gets deleted
    await upsertRedirect(db, { sourcePath: '/c', targetPath: '/a', reason: 'reverse' });
    expect(await lookupRedirect(db, '/a')).toBeNull();
    expect((await lookupRedirect(db, '/b'))?.targetPath).toBe('/a');
    expect((await lookupRedirect(db, '/c'))?.targetPath).toBe('/a');
  });

  test('upsertRedirect clears matching 404 hit and supports 410 Gone', async () => {
    const db = await makeDb();
    expect(await recordNotFoundHit(db, '/guides/legacy/', 'https://google.com/search?q=bulsu')).toBe(true);
    expect(await recordNotFoundHit(db, '/guides/legacy')).toBe(true);
    expect(await recordNotFoundHit(db, '/wp-login.php')).toBe(false);

    const hits = await listNotFoundHits(db);
    expect(hits).toHaveLength(1);
    expect(hits[0]?.hitCount).toBe(2);
    expect(hits[0]?.sampleReferrer).toBe('https://google.com/search');

    await upsertRedirect(db, { sourcePath: '/guides/legacy', statusCode: 410, reason: 'removed' });
    expect(await listNotFoundHits(db)).toEqual([]);
    expect((await lookupRedirect(db, '/guides/legacy'))?.statusCode).toBe(410);

    await recordNotFoundHit(db, '/guides/other');
    await dismissNotFoundHit(db, '/guides/other');
    expect(await listNotFoundHits(db)).toEqual([]);
  });
});
