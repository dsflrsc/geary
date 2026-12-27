# Geary Engineering Remediation Register

Tracks incremental remediation of the 13 findings established in the baseline engineering audit (revision `bc19c73`, available in git history as `ENGINEERING_AUDIT.md`).

## Remediation Register

| Finding ID | Phase | Orig. Status | Orig. Risk | Current Status | Changes | Evidence | Residual Risk | Next Action / Blocker |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **ENG-REL-001** | 1 | PC / NC | High (12) | **Verified** | Added `createTimeoutFetch(5000)` with `AbortSignal.any` signal composition to `createWebClient` (no automatic retries; remote client remains uncached for Error 1101) | `src/lib/server/db/index.ts`, `tests/unit/db-client.test.ts` (timeout + caller abort tests) | Low (remote Turso latency spikes still fail fast as `503`) | None |
| **ENG-OPS-001** | 1 | PC / Unverified | High (12) | **Verified** | Created `docs/OPERATIONS.md`. Maintainer confirmed all 7 indexes from `drizzle/0028_reliability_indexes.sql` exist on live Turso, account MFA is enabled, and Turso PITR/backup recovery is confirmed. | `docs/OPERATIONS.md`, `drizzle/0028_reliability_indexes.sql` | Low | None |
| **ENG-SEC-001** | 1 | PC | High (12) | **Implemented** (partial — Vercel Hobby 1-rule quota) | Primary hosting moved to Vercel (`sin1`). Edge rate-limit rule configured on `POST /api/ask` (`20 req / 60s` per IP → `429`); remaining routes use per-isolate sliding-window rate limits + server-verified hCaptcha on `/contribute`. | `docs/SECURITY.md`, `docs/OPERATIONS.md` §4, `src/lib/server/rate-limit.ts`, `src/lib/server/hcaptcha.ts` | Low–Med (additional edge rules require Vercel Pro) | Optional: add edge rules for `/contribute` & `/admin/auth/callback` if upgraded to Pro |
| **ENG-PERF-001** | 2 | PC | High (12) | **Verified** | Replaced 10+ correlated scalar subqueries in `canonicalEntityCatalog` with explicit indexed `LEFT JOIN`s. Local SQLite benchmark (831 entities, 20-run avg): `avgCatalogMs` `5.34ms`, `avgEventPrefixMs` `1.35ms` (5.2× faster than full map `7.08ms`), all joins use PK/autoindex `SEARCH ... LEFT-JOIN`. | `src/lib/server/directories/entity-catalog.ts`, `tests/unit/reliability.test.ts` | Low (live Turso p99 unmeasured) | Monitor Turso latency post-deploy |
| **ENG-OBS-001** | 2 | PC | Medium (8) | **Verified** | Replaced all 3 raw `console.error` calls with `logServerError()`, guarded by automated scan test in `tests/unit/runtime-guardrails.test.ts` | `src/routes/api/ask/+server.ts`, `src/lib/server/admin-overview.ts`, `tests/unit/runtime-guardrails.test.ts` | Low | None |
| **ENG-OBS-002** | 2 | Unverified | Medium (9) | **Superseded** (Vercel runtime) | Primary runtime moved off Cloudflare Workers to Vercel (`sin1`). Legacy `wrangler.jsonc` observability remains tested until retired; monitor Vercel runtime logs/5xx alerts going forward. | `vercel.json`, `wrangler.jsonc`, `tests/unit/runtime-guardrails.test.ts` | Low | Optional: verify Vercel alert notifications |
| **ENG-CICD-001** | 2 | NC | Medium (8) | **Verified** | `.github/workflows/post-deploy-smoke.yml` now triggers automatically on GitHub `deployment_status` (`state == 'success'`, `environment == 'Production'`), plus `workflow_call` and manual `workflow_dispatch`, checking 9 core routes with bounded retries. | `.github/workflows/post-deploy-smoke.yml`, `docs/OPERATIONS.md` §3 | Low | None |
| **ENG-A11Y-001** | 3 | Unverified | Medium (6) | **Implemented** (auto+kb pass, SR pending) | Ran live Playwright WCAG 2.2 AA audit across 13 routes (light & dark), 375px reflow, target-size, reduced-motion, and keyboard flows. **Found & fixed** WCAG 2.5.8 `target-size` defect on `/calendar` event bars (22px → 24px via `my-0 min-h-6` in `CalendarMonthGrid.svelte:188`). Re-verified **0 violations** light & dark. | Live Playwright run (13/13 routes, 0 axe violations, 0 mobile overflow, skip link / `/` search / modal Enter+Esc focus restore / `aria-live` count / `aria-pressed` verified) | Low (automated + keyboard verified; real screen-reader speech output untested) | Maintainer: quick NVDA/VoiceOver/Orca listen-through of checklist below |
| **ENG-COMP-001** | 3 | Unverified | Medium (6) | **Implemented** (automated pruner ready; formal legal review optional) | Updated `/privacy` and replaced Turnstile with hCaptcha. Added `src/lib/server/retention.ts`, CLI `scripts/prune-retention.ts` (`bun run db:prune:retention`, dry-run default, `--apply` to delete), and unit test `tests/unit/retention.test.ts` enforcing the published retention windows (90d resolved contributions, 30d post-expiry invites, 365d audit logs) without logging PII. | `src/routes/privacy/+page.svelte`, `src/lib/server/retention.ts`, `scripts/prune-retention.ts`, `tests/unit/retention.test.ts` | Low (run periodically or via cron; legal review optional) | Run `bun run db:prune:retention -- --apply` periodically |
| **ENG-TEST-001** | 3 | Unverified | Medium (6) | **Verified** (Vercel target) | Deterministic `tests/unit/runtime-guardrails.test.ts` and `tests/unit/iso-25010-2023.test.ts` run in CI alongside `bun run build` (`@sveltejs/adapter-vercel`). Obsolete Wrangler/`build:cloudflare` smoke gap retired after PR #180 removed the Cloudflare build target. | `tests/unit/runtime-guardrails.test.ts`, `tests/unit/iso-25010-2023.test.ts`, `bun run build` | Low | None |
| **ENG-QUAL-001** | 4 | NC / PC | Medium (6) | **Implemented** (partial — further split optional) | Decomposed `src/lib/server/repositories/admin.ts` (1,714L) into 7 domain modules + barrel. Extracted `editor-constants.ts` (types, tool configs, pure geometry helpers), `MapZoomControls.svelte`, and `MapEmptyInspector.svelte` from `src/routes/admin/map/+page.svelte`. | `src/lib/server/repositories/admin/*.ts`, `src/lib/components/admin/map/*`, `tests/unit/runtime-guardrails.test.ts` | Low–Med (remaining canvas/inspector template in `admin/map/+page.svelte` still large) | Optional: extract SVG canvas & building inspector panels in a follow-up |
| **ENG-API-001** | 4 | NC | Medium (6) | **Verified** | Updated `apiError()` to emit RFC 9457 fields (`type`, `title`, `status`, `detail`) alongside legacy `error` field | `src/lib/server/api.ts`, `tests/unit/reliability.test.ts` | Low | None |
| **ENG-DOC-001** | 4 | PC | Low (4) | **Verified** | Added `ENGINEERING.md`, `ENGINEERING_AUDIT.md`, and `ENGINEERING_REMEDIATION.md` to CI `paths-ignore` | `.github/workflows/ci.yml` | None | None |

---

## Technical Privacy Inventory (`ENG-COMP-001`, for RA 10173 Review)

*Technical facts only — does not establish legal retention periods or certify compliance.*

| Data Category | Storage / Processor | Purpose | Publicly Exposed? |
| --- | --- | --- | --- |
| Admin GitHub login, role, avatar | Turso `admin_users` + `HttpOnly` signed session cookie | Admin authentication & RBAC | No |
| Editor email, name, position, password hash | Turso `editor_users` / `editor_invites` | Editor authentication & onboarding | No |
| Admin audit logs (`actor_login`, action, summary) | Turso `admin_audit_logs` | Change accountability | No |
| Contribution submissions (message + optional email) | Turso `contributions` | Review student corrections | No |
| hCaptcha verification token | Sent server-side to hCaptcha `siteverify` API | Abuse prevention | No |
| Client IP (transient) | In-memory `Map` in `rate-limit.ts` (never persisted to DB) | Burst rate limiting | No |
| Privacy-respecting page metrics | Umami (`cloud.umami.is`) | Product analytics | No |

**Privacy contact:** `geary.contact@gmail.com`

**Maintainer-proposed retention schedule (published on `/privacy`):**
- Resolved `contributions`: 90 days
- `admin_audit_logs`: 12 months
- Expired `editor_invites`: 30 days after expiration
- Former editor account info (`editor_users`): 30 days after closure, subject to justified exceptions
- Active admin/editor accounts (`admin_users`, `editor_users`): duration of authorization
- Rate-limiting IP info (`rate-limit.ts`): until applicable rate-limiting window expires
- Ask Geary prompts (`/api/ask`): no application-side retention by default
- Observability logs: shortest practical provider-supported period
- Backups: applicable recovery retention period

**Remaining follow-ups:** Run `bun run db:prune:retention -- --apply` periodically (or wire to a scheduled job) to enforce retention windows automatically; formal legal/RA 10173 counsel review and any institutional DPO designation remain separate from maintainer policy approval.

---

## Manual WCAG 2.2 AA Verification Checklist (`ENG-A11Y-001`)

Run with keyboard-only + NVDA or VoiceOver (light & dark mode, 375px & 1280px):
- [ ] Homepage (`/`) & unified search: open via `/`, arrow-key select, `Escape` closes and restores focus.
- [ ] Student Guides (`/guides`, `/guides/[slug]`): category chips `aria-pressed`, heading order, TOC jump focus.
- [ ] Documents (`/documents`, `/documents/[slug]`): sortable column headers (`aria-sort`), mobile sort chips.
- [ ] Directories (`/directories`, `/directories/[slug]`): modal open/close focus restoration, `Showing X of Y` live announcement.
- [ ] Academic Calendar (`/calendar`): month navigation, event modal/popover keyboard dismissal.
- [ ] Campus Map (`/map`) + `/directories/campus-map-directory`: non-visual discovery of buildings/offices.
- [ ] Admin login & core editor forms: labeled fields, error messages linked, visible focus rings.

---

## Before-and-After Summary

| Metric | Audit Baseline (`bc19c73`) | After Remediation |
| --- | --- | --- |
| Findings verified/closed in repo | 0 / 13 | **8 / 13** (`ENG-REL-001`, `ENG-OPS-001`, `ENG-PERF-001`, `ENG-OBS-001`, `ENG-CICD-001`, `ENG-TEST-001`, `ENG-API-001`, `ENG-DOC-001`) |
| Findings implemented (partial / optional follow-up) | 0 / 13 | **4 / 13** (`ENG-SEC-001`, `ENG-A11Y-001`, `ENG-COMP-001`, `ENG-QUAL-001`) |
| Findings superseded by hosting migration | 0 / 13 | **1 / 13** (`ENG-OBS-002`) |
| Findings blocked on external access/legal | 0 / 13 | **0 / 13** |
| Findings intentionally deferred | 0 / 13 | **0 / 13** |
| High-risk repo-side gaps remaining | 4 | **0 repo-side** (2 external ops/WAF checks pending) |
| Raw `console.error` calls in `src/` | 3 | **0** (all route through `logServerError`) |
| Remote Turso HTTP timeout | None | **5,000 ms** (`AbortSignal.timeout` + caller signal composition) |
| Client error payload standard | `{ error }` only | RFC 9457 (`type`, `title`, `status`, `detail`) + legacy `error` |
