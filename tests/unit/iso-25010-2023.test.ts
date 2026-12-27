/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ASK_GEARY_ENABLED } from '../../src/lib/event-config';
import {
  apiError,
  checkApiRateLimit,
  MAX_API_QUERY_LENGTH,
} from '../../src/lib/server/api';
import { verifyHCaptcha } from '../../src/lib/server/hcaptcha';
import { resetRateLimits } from '../../src/lib/server/rate-limit';
import { isLocalDatabaseUrl } from '../../scripts/dev-database';
import { GET as getCalendar } from '../../src/routes/api/v1/calendar/+server';
import { GET as getMap } from '../../src/routes/api/v1/map/+server';
import { GET as getBuilding } from '../../src/routes/api/v1/map/buildings/[id]/+server';
import { POST as postAsk } from '../../src/routes/api/ask/+server';

process.env.TURSO_DATABASE_URL ||= 'file:local.db';

function makeEvent<T extends { url: URL }>(url: string): T {
  return { url: new URL(url, 'https://geary.bulsu.tools'), params: {} } as unknown as T;
}

describe('ISO/IEC 25010:2023 compliance guardrails', () => {
  describe('3.9 Safety (Operational constraint, Risk identification, Fail safe, Hazard warning)', () => {
    test('3.9.1 / 3.9.3: dev-to-prod sync refuses to overwrite production without explicit flag', () => {
      const proc = Bun.spawnSync(
        ['bun', resolve(process.cwd(), 'scripts/sync-dev-to-prod.ts')],
        {
          env: {
            ...process.env,
            DEV_DATABASE_URL: 'http://127.0.0.1:8080',
            PROD_TURSO_DATABASE_URL: 'https://example-prod-guard.invalid',
            PROD_TURSO_AUTH_TOKEN: 'dummy-token',
          },
          stdout: 'pipe',
          stderr: 'pipe',
        },
      );
      expect(proc.exitCode).toBe(1);
      const stderr = new TextDecoder().decode(proc.stderr);
      expect(stderr).toContain('--confirm-overwrite-prod');
    });

    test('3.9.1: local dev database guard rejects remote production URLs', () => {
      expect(isLocalDatabaseUrl('http://127.0.0.1:8080')).toBe(true);
      expect(isLocalDatabaseUrl('file:local.db')).toBe(true);
      expect(isLocalDatabaseUrl('libsql://geary-prod.aws-ap-southeast-1.turso.io')).toBe(false);
      expect(isLocalDatabaseUrl('https://geary-prod.aws-ap-southeast-1.turso.io')).toBe(false);
    });

    test('3.9.3: hCaptcha verification fails closed on invalid, oversized, or errored inputs', async () => {
      const okFetch = (async () => Response.json({ success: true })) as unknown as typeof fetch;
      expect(await verifyHCaptcha('', 'secret', okFetch)).toBe(false);
      expect(await verifyHCaptcha('token', '', okFetch)).toBe(false);
      expect(await verifyHCaptcha('x'.repeat(4097), 'secret', okFetch)).toBe(false);
      expect(
        await verifyHCaptcha(
          'token',
          'secret',
          (async () => new Response('upstream error', { status: 502 })) as unknown as typeof fetch,
        ),
      ).toBe(false);
      expect(
        await verifyHCaptcha(
          'token',
          'secret',
          (async () => new Response('not-json', { status: 200 })) as unknown as typeof fetch,
        ),
      ).toBe(false);
    });

    test('3.9.1 / 3.9.3: /api/ask fails safely when disabled or given invalid/short input', async () => {
      const req = new Request('http://localhost/api/ask', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ query: 'a' }),
      });
      const res = await postAsk({
        request: req,
        platform: { env: {} },
      } as unknown as Parameters<typeof postAsk>[0]);
      expect(res.status).toBe(ASK_GEARY_ENABLED ? 400 : 503);
      expect(res.headers.get('cache-control')).toBe('no-store');
    });

    test('3.9.2 / 3.9.4: unofficial status, staleness, and AI verification warnings are present', () => {
      const freshness = readFileSync('src/lib/components/FreshnessNotice.svelte', 'utf8');
      expect(freshness).toContain('Confirm details with the university office');

      const terms = readFileSync('src/routes/terms/+page.svelte', 'utf8');
      expect(terms).toContain('Unofficial Status');

      const llms = readFileSync('src/routes/llms.txt/+server.ts', 'utf8');
      expect(llms).toContain('Always verify time-sensitive fees, schedules, and forms');

      const askPanel = readFileSync('src/lib/components/AskPanel.svelte', 'utf8');
      expect(askPanel).toContain('Verify official fees, dates, and forms with BulSU offices.');
      expect(askPanel).toContain("turn.phase === 'uncited'");
    });
  });

  describe('3.3.1 Compatibility (Co-existence & CSP isolation)', () => {
    test('CSP isolates hCaptcha and Umami without unsafe-eval or script/frame wildcards', () => {
      const viteConfig = readFileSync('vite.config.ts', 'utf8');
      expect(viteConfig).toContain("'object-src': ['none']");
      expect(viteConfig).toContain("'frame-ancestors': ['none']");
      expect(viteConfig).toContain("'base-uri': ['self']");
      expect(viteConfig).toContain('https://js.hcaptcha.com');
      expect(viteConfig).toContain('https://newassets.hcaptcha.com');
      expect(viteConfig).toContain('https://*.hcaptcha.com');
      expect(viteConfig).not.toContain('unsafe-eval');
      expect(viteConfig).not.toContain("'script-src': ['*']");
      expect(viteConfig).not.toContain("'frame-src': ['*']");
    });
  });

  describe('3.4.8 Interaction Capability (Self-descriptiveness)', () => {
    test('/api/v1/* errors return structured RFC 9457 problem JSON without leaking internals', async () => {
      const calendarErr = await getCalendar(makeEvent('/api/v1/calendar?category=invalid-cat'));
      expect(calendarErr.status).toBe(400);
      expect(calendarErr.headers.get('cache-control')).toBe('no-store');
      const calBody = (await calendarErr.json()) as Record<string, unknown>;
      expect(calBody).toMatchObject({
        type: 'about:blank',
        title: 'Bad Request',
        status: 400,
      });
      expect(typeof calBody.detail).toBe('string');
      expect(calBody.error).toBe(calBody.detail);
      expect(JSON.stringify(calBody)).not.toMatch(/\/home\/|node_modules|at\s+\w+\s+\(/);

      const mapErr = await getMap(makeEvent('/api/v1/map?category=invalid-cat'));
      expect(mapErr.status).toBe(400);
      expect(mapErr.headers.get('cache-control')).toBe('no-store');
      const mapBody = (await mapErr.json()) as Record<string, unknown>;
      expect(mapBody).toMatchObject({
        type: 'about:blank',
        title: 'Bad Request',
        status: 400,
      });

      const buildingErr = await getBuilding({
        url: new URL('https://geary.bulsu.tools/api/v1/map/buildings/nonexistent-id'),
        params: { id: 'nonexistent-id' },
      } as unknown as Parameters<typeof getBuilding>[0]);
      expect([404, 503]).toContain(buildingErr.status);
      expect(buildingErr.headers.get('cache-control')).toBe('no-store');
      const bldBody = (await buildingErr.json()) as Record<string, unknown>;
      expect(bldBody).toMatchObject({
        type: 'about:blank',
        status: buildingErr.status,
      });
      expect(JSON.stringify(bldBody)).not.toMatch(/SQLITE|map_buildings|\/home\/|node_modules/i);

      const notFound = apiError('Building not found', 404);
      expect(notFound.status).toBe(404);
      expect(await notFound.json()).toMatchObject({
        type: 'about:blank',
        title: 'Not Found',
        status: 404,
        detail: 'Building not found',
        error: 'Building not found',
      });

      const unavailable = apiError('Service unavailable', 503);
      expect(unavailable.status).toBe(503);
      expect(unavailable.headers.get('retry-after')).toBe('30');
      expect(unavailable.headers.get('cache-control')).toBe('no-store');
    });
  });

  describe('3.2.3 Capacity & 3.8.2 Scalability (Bounded API queries & rate limits)', () => {
    test('/api/v1/calendar and /api/v1/map reject queries exceeding MAX_API_QUERY_LENGTH', async () => {
      const oversized = 'a'.repeat(MAX_API_QUERY_LENGTH + 1);
      const calRes = await getCalendar(makeEvent(`/api/v1/calendar?q=${oversized}`));
      expect(calRes.status).toBe(400);
      const calBody = (await calRes.json()) as { error: string };
      expect(calBody.error).toContain(`max ${MAX_API_QUERY_LENGTH}`);

      const mapRes = await getMap(makeEvent(`/api/v1/map?q=${oversized}`));
      expect(mapRes.status).toBe(400);
      const mapBody = (await mapRes.json()) as { error: string };
      expect(mapBody.error).toContain(`max ${MAX_API_QUERY_LENGTH}`);
    });

    test('public API rate limiter returns 429 with retry-after once capacity threshold is exceeded', async () => {
      resetRateLimits();
      const request = new Request('https://geary.bulsu.tools/api/v1/map', {
        headers: { 'x-forwarded-for': '198.51.100.77' },
      });
      for (let i = 0; i < 120; i++) {
        expect(checkApiRateLimit(request, 'iso-test')).toBeNull();
      }
      const blocked = checkApiRateLimit(request, 'iso-test');
      expect(blocked).not.toBeNull();
      expect(blocked?.status).toBe(429);
      expect(Number(blocked?.headers.get('retry-after'))).toBeGreaterThan(0);
      const body = (await blocked?.json()) as { status: number; title: string };
      expect(body).toMatchObject({ status: 429, title: 'Too Many Requests' });
      resetRateLimits();
    });
  });
});
