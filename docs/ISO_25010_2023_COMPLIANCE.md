# ISO/IEC 25010:2023 Product Quality Compliance Matrix

Self-assessment and verification traceability baseline for **Geary — Unofficial BulSU Student Information Portal** aligned to **ISO/IEC 25010:2023(E)** (*Systems and software engineering — Systems and software Quality Requirements and Evaluation (SQuaRE) — Product quality model*, Second Edition, 2023-11).

> **Scope & Obligation Note:** Per [ENGINEERING.md](../ENGINEERING.md) §24, ISO/IEC 25010:2023 is adopted as a voluntary engineering quality benchmark and handover traceability model. This matrix documents verifiable codebase evidence and automated checks; it is a self-assessment and does not represent accredited third-party ISO certification.

---

## 1. Stakeholder Perspectives *(Annex D, Table D.1)*

| Stakeholder Group | Geary Mapping | Primary Quality Needs |
| :--- | :--- | :--- |
| **Primary users** | BulSU students (mobile-first, often on intermittent cellular data) | Functional suitability, Interaction capability, Performance efficiency, Reliability, Safety (clear unofficial status & office-verification warnings on fees, schedules, and forms) |
| **Secondary users** | Student editors, administrators, and public contributors | Security (OAuth/PBKDF2 auth, RBAC, audit logging), Maintainability, Interaction capability (admin map/calendar/directory/guide editors), Safety (fail-safe saves, explicit destructive-action guards) |
| **Indirect / ecosystem users** | External API, MCP, search engine, and LLM consumers (`/api/v1/*`, `/llms.txt`, `/search-index.json`, `/ask-index.json`) | Compatibility (Interoperability, Co-existence), Reliability (schema stability, clean `503`/`429` degradation), Self-descriptiveness (RFC 9457 error responses), Safety (explicit attribution and dates) |

---

## 2. Measurement Framework *(Annex C, Table C.1)*

| Measurement Layer | ISO/IEC 25010 Annex C Role | Geary Tooling & Cadence |
| :--- | :--- | :--- |
| **Internal quality (Static)** | Code structure, types, schemas, CSP config, dependency hygiene | `oxlint` (`bun run lint`), `svelte-check` (`bun run check`), `drizzle-kit check`, `bun audit --audit-level=high`, CodeQL SAST, Gitleaks, static guardrail tests (`runtime-guardrails.test.ts`, `iso-25010-2023.test.ts`) |
| **External quality (Dynamic / Runtime)** | Executable behavior under unit, API, browser, and security testing | `bun test tests/unit` (30 suites), Playwright E2E (`smoke.spec.ts`, `security.spec.ts`, `calendar-workspace.spec.ts`, `guide-resources.spec.ts`, `map-attribution.spec.ts`, `contribution-hcaptcha.spec.ts`), `@axe-core/playwright`, post-deploy smoke workflow |
| **Quality in use (Operational)** | Real-world student task effectiveness, mobile speed, and availability | Core Web Vitals targets (`LCP <= 2.5s`, `INP <= 200ms`, `CLS <= 0.1`, `TTFB <= 800ms`), Vercel `sin1` edge SWR caching (`s-maxage=60, stale-while-revalidate=300`), Umami privacy-respecting analytics, freshness review cadence (`freshness.test.ts`) |

---

## 3. Full 9-Characteristic × 40-Subcharacteristic Traceability Matrix

Status legend: **Met** (implemented and verified by automated checks) · **Partial** (implemented with documented manual or operational boundary) · **N/A** (out of scope with rationale).

### 3.1 Functional Suitability

| ID | Subcharacteristic | Status | Geary Evidence & Controls | Verification / CI |
| :--- | :--- | :--- | :--- | :--- |
| `3.1.1` | **Functional completeness** | Met | Covers Student Guides, University Documents, Canonical Directories, Interactive Campus Maps (Main + Sarmiento, Bustos, Meneses, Hagonoy, San Rafael), Academic Calendar, Unified Search, Ask Geary, Public Contributions, Admin CMS, `/api/v1/*`, `/llms.txt`, and MCP tooling. | `TC-BLD-03`, `TC-UNIT-01`–`12`, `TC-E2E-01`–`09`, `ci.yml` (`verify`, `e2e`) |
| `3.1.2` | **Functional correctness** | Met | Zod frontmatter & contribution validation (`src/lib/content-schema.ts`, `repositories/contributions.ts`), weighted search scoring, canonical entity reconciliation (`acre.test.ts`, `directory-canonical.test.ts`), calendar date-span parsing, SVG map editor geometry math. | `content.test.ts`, `search.test.ts`, `api.test.ts`, `api-directories.test.ts`, `calendar.test.ts`, `map-editor.test.ts`, `acre.test.ts` |
| `3.1.3` | **Functional appropriateness** | Met | Task-focused student flows (home hero search, category filtering, direct office-to-map deep links, document requirement checklists, calendar month/schedule views, contextual "Suggest an edit" dialogs). | `TC-E2E-01`–`09`, `calendar-workspace.spec.ts`, `guide-resources.spec.ts` |

### 3.2 Performance Efficiency

| ID | Subcharacteristic | Status | Geary Evidence & Controls | Verification / CI |
| :--- | :--- | :--- | :--- | :--- |
| `3.2.1` | **Time behaviour** | Met | Vercel `sin1` deployment (`vercel.json`), CDN edge SWR (`s-maxage=60, stale-while-revalidate=300` in `src/lib/server/cache.ts`), weak `ETag`/`304` on `/api/v1/*`, parallelized `Promise.all` route loaders, `< 16ms` synchronous client search filtering. | `TC-BLD-03`, `TC-UNIT-01`, `TC-UNIT-05`, `api.test.ts` |
| `3.2.2` | **Resource utilization** | Met | Strict index payload budgets (`/search-index.json < 300 KB`, `/ask-index.json < 600 KB`), grouped SQL count queries on `/api/v1/directories`, lean Svelte 5 client runtime, paginated `LIMIT 50 OFFSET ?` DB sync (`scripts/sync-dev-to-prod.ts`). | `TC-BLD-03`, `smoke.spec.ts`, `api-directories.test.ts` |
| `3.2.3` | **Capacity** | Met | Explicit server bounds: `MAX_API_QUERY_LENGTH = 100` (`src/lib/server/api.ts`), `MAX_QUERY_LENGTH = 500`, `MAX_SOURCES = 8`, `MAX_SOURCE_TEXT = 4000`, `MAX_ANSWER_TOKENS = 700` (`src/routes/api/ask/+server.ts`), contribution field length caps, and per-IP sliding-window rate limits (`120 req/min` on `/api/v1/*`, `20 req/min` on `/api/ask`, `5 req/min` on `/contribute`). | `TC-ISO-01` (`iso-25010-2023.test.ts`), `contributions.test.ts`, `security.test.ts` |

### 3.3 Compatibility

| ID | Subcharacteristic | Status | Geary Evidence & Controls | Verification / CI |
| :--- | :--- | :--- | :--- | :--- |
| `3.3.1` | **Co-existence** | Met | Strict nonce-based `Content-Security-Policy` (`vite.config.ts`) isolates third-party scripts/frames (hCaptcha `js.hcaptcha.com`/`*.hcaptcha.com`, Umami `cloud.umami.is`) with `object-src: 'none'`, `frame-ancestors: 'none'`, `base-uri: 'self'`, and no `unsafe-eval` or wildcard script/frame origins. | `TC-ISO-01` (`iso-25010-2023.test.ts`), `security.spec.ts` |
| `3.3.2` | **Interoperability** | Met | Public read-only JSON REST endpoints (`/api/v1/{calendar,directories,map}`) with explicit CORS headers and RFC 9457 Problem Details, `/llms.txt` index, JSON-LD structured data, `sitemap.xml`, `robots.txt`, ISO 8601 dates, and MCP admin tooling (`scripts/mcp-admin.ts`). | `api.test.ts`, `api-directories.test.ts`, `llms-txt.test.ts`, `seo.test.ts`, `mcp.test.ts`, `mcp-admin.test.ts` |

### 3.4 Interaction Capability *(renamed from Usability in 2023)*

| ID | Subcharacteristic | Status | Geary Evidence & Controls | Verification / CI |
| :--- | :--- | :--- | :--- | :--- |
| `3.4.1` | **Appropriateness recognizability** | Met | Immediate portal identity ("The Better BulSU Student Handbook — Student-managed information portal"), domain icons, quick navigation links, and structured category descriptions. | `TC-E2E-01`, `TC-E2E-03`, `smoke.spec.ts` |
| `3.4.2` | **Learnability** | Met | Familiar search-first entry with `/` and `Ctrl+K` shortcut cues, example questions in Ask Geary, clear breadcrumbs, interactive `/api` explorer, and labeled admin editor toolbars. | `TC-E2E-01`, `TC-E2E-09`, `smoke.spec.ts` |
| `3.4.3` | **Operability** | Met | Full keyboard navigation, mobile-first reflow with zero horizontal overflow at `375px`/`390px`, accessible map building/location search fallback without requiring canvas clicks, touch/keyboard calendar navigation, and admin undo/redo/zoom/transform tools. | `TC-E2E-01`, `TC-E2E-03`, `TC-E2E-04`, `TC-E2E-08`, `calendar-workspace.spec.ts`, `map-editor.test.ts` |
| `3.4.4` | **User error protection** | Met | Client + server Zod validation, retained form inputs after failed `/contribute` submission, `useUnsavedChangesGuard` on forms, explicit confirmation `alertdialog` before deleting contributions/admin records, and `--confirm-overwrite-prod` guard on prod DB sync. | `contributions.test.ts`, `security.spec.ts`, `iso-25010-2023.test.ts` |
| `3.4.5` | **User engagement** | Met | Cohesive BulSU crimson/gold design tokens (`docs/DESIGN_SYSTEM.md`), `~65ch` prose measure, Light / Dark / System theme switcher with zero-flash persistence, and `prefers-reduced-motion` support. | `TC-E2E-08`, `TC-A11Y-03`, `smoke.spec.ts` |
| `3.4.6` | **Inclusivity** | Met | Target **WCAG 2.2 Level AA** contrast, semantic HTML5 landmarks, single `<h1>` per page, `aria-expanded`/`role="listbox"` semantics, light and dark `@axe-core/playwright` audits across core routes. | `TC-A11Y-01`, `TC-A11Y-02`, `TC-A11Y-03`, `ci.yml` (`e2e`) |
| `3.4.7` | **User assistance** | Met | Friendly `+error.svelte` recovery links (`404`/`503`), zero-match search guidance, contextual "Suggest an edit" prompts on guides/documents/directories/map/calendar, and Ask Geary Q&A with cited sources. | `TC-E2E-02`, `TC-E2E-05`, `TC-E2E-09`, `smoke.spec.ts` |
| `3.4.8` | **Self-descriptiveness** | Met | RFC 9457 problem JSON (`type`, `title`, `status`, `detail`, `error`) on `/api/v1/*` with actionable error details and zero stack-trace/SQL leakage; visible `updatedDate` / verified dates, source citations, and `FreshnessNotice` staleness indicators on public content. | `TC-ISO-01` (`iso-25010-2023.test.ts`), `freshness.test.ts`, `api.test.ts` |

### 3.5 Reliability

| ID | Subcharacteristic | Status | Geary Evidence & Controls | Verification / CI |
| :--- | :--- | :--- | :--- | :--- |
| `3.5.1` | **Faultlessness** | Met | Strict TypeScript (`strict: true`, `checkJs: true`), `oxlint`, `svelte-check`, Drizzle migration consistency checks, 30 unit test suites, and deterministic E2E/security CI gates on every PR. | `ci.yml` (`verify`, `e2e`, `security`), `reliability.test.ts`, `runtime-guardrails.test.ts` |
| `3.5.2` | **Availability** | Met | Stateless serverless SSR on Vercel (`sin1`) backed by Turso (`aws-ap-southeast-1`), CDN SWR serving, `503` + `Retry-After` degradation when DB is unreachable without crashing unrelated pages, and automated post-deploy smoke workflow. | `post-deploy-smoke.yml`, `TC-BLD-04`, `reliability.test.ts` |
| `3.5.3` | **Fault tolerance** | Met | Optional dependencies isolated so outages never block core guides/documents/directories/map/calendar: Ask Geary degrades gracefully when disabled/unavailable, hCaptcha fails closed, offline `/search-index.json` shows non-crashing fallback, and secondary route enrichments catch and log errors safely. | `TC-E2E-02`, `TC-E2E-09`, `reliability.test.ts`, `contributions.test.ts`, `iso-25010-2023.test.ts` |
| `3.5.4` | **Recoverability** | Met | Reproducible Drizzle SQL migrations (`drizzle/`), idempotent ACRE index rebuild (`acre.test.ts`), `+error.svelte` navigation recovery, Vercel deployment rollback, and bidirectional dev/prod Turso sync scripts (`db:sync:prod-to-dev`, `db:sync:dev-to-prod`). | `acre.test.ts`, `db-client.test.ts`, `iso-25010-2023.test.ts` |

### 3.6 Security

| ID | Subcharacteristic | Status | Geary Evidence & Controls | Verification / CI |
| :--- | :--- | :--- | :--- | :--- |
| `3.6.1` | **Confidentiality** | Met | Server-only secrets (`SESSION_SECRET`, `GITHUB_CLIENT_SECRET`, `TURSO_AUTH_TOKEN`, `HCAPTCHA_SECRET_KEY`, `CLOUDFLARE_AI_API_TOKEN`), `cache-control: no-store` on `/admin/*`, `/contribute`, `/api/ask`, private contributions dashboard, Gitleaks secret scanning, and sanitized public errors. | `docs/SECURITY.md`, `security.test.ts`, `security.spec.ts`, `iso-25010-2023.test.ts`, `ci.yml` (`security`) |
| `3.6.2` | **Integrity** | Met | Svelte auto-escaping, HTML/URI sanitization in `compileArticle()` and `renderAskAnswerHtml()`, Drizzle parameterized queries, Zod validation, `sanitizeSources()` internal URL allowlist, CSRF/OAuth `state` verification, CodeQL SAST, and `bun audit --audit-level=high`. | `TC-SEC-01`, `TC-SEC-02`, `security.test.ts`, `security.spec.ts`, `codeql.yml`, `dependency-review.yml` |
| `3.6.3` | **Non-repudiation** | Met | `admin_audit_logs` records actor, action, target, and UTC timestamp for administrative mutations (articles, calendar, map, directories, users, contributions) while omitting secrets and contributor PII. | `admin.test.ts`, `contributions.test.ts`, `freshness.test.ts` |
| `3.6.4` | **Accountability** | Met | Named GitHub OAuth admin identities and invited email-backed editor identities linked to every `admin_audit_logs` entry; server-side structured JSON error logging via `logServerError` (verified zero raw `console.error` calls). | `runtime-guardrails.test.ts`, `admin.test.ts`, `security.test.ts` |
| `3.6.5` | **Authenticity** | Met | HMAC-SHA256 signed session tokens (`MIN_SESSION_SECRET_LENGTH = 32`, `timingSafeEqual`), single-use `geary_oauth_state` cookie, `PBKDF2-SHA256` (`100_000` iterations) for editors, 48h SHA-256 hashed single-use invite tokens, and per-request DB role/revocation re-checks. | `security.test.ts`, `security.spec.ts` |
| `3.6.6` | **Resistance** *(new in 2023)* | Met | Multi-layer abuse resistance: server-verified hCaptcha (fail-closed) on `/contribute`, Vercel Firewall edge rate-limiting rule on `POST /api/ask`, plus per-isolate sliding-window rate limits (`src/lib/server/rate-limit.ts`) on `/api/ask`, `/api/v1/*`, `/contribute`, `/admin/auth/callback`, `/admin/invite/*`, and `?/password`. | `contributions.test.ts`, `security.test.ts`, `iso-25010-2023.test.ts`, `contribution-hcaptcha.spec.ts` |

### 3.7 Maintainability

| ID | Subcharacteristic | Status | Geary Evidence & Controls | Verification / CI |
| :--- | :--- | :--- | :--- | :--- |
| `3.7.1` | **Modularity** | Met | Clean domain boundaries across `src/lib/server/repositories/`, `src/lib/server/directories/`, `src/lib/server/ask/`, `src/routes/api/v1/`, decomposed admin repository barrel, and single-source `src/data/categories.ts`. | `runtime-guardrails.test.ts`, `TC-BLD-01` |
| `3.7.2` | **Reusability** | Met | Shared canonical `directory_entities` & `directory_relationships` link layer across Guides, Documents, Directories, Campus Map, and Academic Calendar; shared UI primitives (`ContributionDialog`, `SeoHead`, `FreshnessNotice`, `AcademicCalendar`). | `directory-canonical.test.ts`, `acre.test.ts`, `resource-links.test.ts` |
| `3.7.3` | **Analysability** | Met | Structured JSON error logging with nested `error.cause` unwinding (`src/lib/server/log.ts`), `oxlint`, `svelte-check`, CodeQL SAST, and explicit test case specs in `docs/TESTING.md`. | `runtime-guardrails.test.ts`, `ci.yml`, `codeql.yml` |
| `3.7.4` | **Modifiability** | Met | Immutable versioned Drizzle SQL migrations (`drizzle-kit check`), isolated adapter/config in `vite.config.ts`, isolated hCaptcha module (`src/lib/server/hcaptcha.ts`), and clean doc-first contracts in `docs/`. | `ci.yml` (`drizzle-kit check`), `content.test.ts` |
| `3.7.5` | **Testability** | Met | 30 deterministic Bun unit test files, 6 Playwright browser/a11y/security specs, local Docker `sqld` (`http://127.0.0.1:8080`) and disposable temp SQLite DBs, plus injectable `fetch` / `env` seams on server helpers. | `bun test`, `bun run test:e2e`, `ci.yml` |

### 3.8 Flexibility *(renamed from Portability in 2023)*

| ID | Subcharacteristic | Status | Geary Evidence & Controls | Verification / CI |
| :--- | :--- | :--- | :--- | :--- |
| `3.8.1` | **Adaptability** | Met | Demonstrated by clean migrations across hosting targets (Cloudflare Workers → Vercel `nodejs22.x` via `@sveltejs/adapter-vercel`), spam verification providers (Turnstile → hCaptcha), and local SQLite vs. remote Turso libSQL (`db-client.test.ts`). | `db-client.test.ts`, `bun run build`, `ci.yml` |
| `3.8.2` | **Scalability** | Met | Stateless serverless SSR on Vercel (`sin1`), CDN edge SWR (`s-maxage=60, stale-while-revalidate=300`), weak `ETag`/`304`, grouped SQL aggregations, bounded query/payload limits, and Turso remote read scaling. | `api.test.ts`, `api-directories.test.ts`, `iso-25010-2023.test.ts` |
| `3.8.3` | **Installability** | Met | Zero-friction local setup via Docker Compose (`bun run dev:docker` + `bun run db:sync:prod-to-dev`) or bare-metal Bun (`bun install --frozen-lockfile && bun run db:push && bun run db:seed && bun run dev`). | `docs/CONTRIBUTING.md`, `docker-compose.yml`, `ci.yml` |
| `3.8.4` | **Replaceability** | Met | External services isolated behind thin server adapters: `src/lib/server/hcaptcha.ts` (captcha), `src/lib/server/ask/ai.ts` (Workers AI REST/binding), `src/lib/server/db/` (libSQL/Turso), and `vite.config.ts` (hosting adapter). | `contributions.test.ts`, `ask-api.test.ts`, `db-client.test.ts` |

### 3.9 Safety *(new characteristic in 2023)*

| ID | Subcharacteristic | Status | Geary Evidence & Controls | Verification / CI |
| :--- | :--- | :--- | :--- | :--- |
| `3.9.1` | **Operational constraint** | Met | Hard server-side bounds (`MAX_API_QUERY_LENGTH`, `MAX_QUERY_LENGTH`, `MAX_SOURCES`, contribution field caps, rate limits) and `vite.config.ts` dev-server guard refusing remote production DB URLs during `bun run dev`. | `TC-ISO-01` (`iso-25010-2023.test.ts`), `contributions.test.ts` |
| `3.9.2` | **Risk identification** | Met | Tracks stale/unverified institutional content via `review_state` and `evaluateFreshness()` (`needsReview`, `isStalePublic` > 1 year), surfaces review counts in admin overview, and requires explicit source attribution on articles and documents. | `freshness.test.ts`, `admin-overview.test.ts`, `content.test.ts`, `iso-25010-2023.test.ts` |
| `3.9.3` | **Fail safe** | Met | Verification and destructive paths fail closed: `verifyHCaptcha` rejects missing/oversized/errored responses, `scripts/sync-dev-to-prod.ts` aborts without `--confirm-overwrite-prod`, `/admin` fails closed on missing/invalid sessions, and Ask Geary/DB outages return clean `503` without corrupting data. | `TC-ISO-01` (`iso-25010-2023.test.ts`), `contributions.test.ts`, `security.test.ts`, `reliability.test.ts` |
| `3.9.4` | **Hazard warning** | Met | Visible warnings against relying on stale or unofficial information: `FreshnessNotice.svelte` advises confirming details with the university office when unverified over a year, `/terms` states Unofficial Status & Non-Affiliation, `/llms.txt` instructs consumers to verify time-sensitive fees/schedules/forms, and `AskPanel.svelte` displays an AI verification caveat and rejects uncited answers. | `TC-ISO-01` (`iso-25010-2023.test.ts`), `llms-txt.test.ts`, `freshness.test.ts` |
| `3.9.5` | **Safe integration** | Met | External links open with `rel="noopener noreferrer"` where appropriate, unsafe Markdown/link schemes (`javascript:`, `data:`) are stripped, campus map displays OpenStreetMap `ODbL-1.0` attribution, and third-party embeds/scripts are constrained by strict nonce CSP. | `map-attribution.spec.ts`, `resource-links.test.ts`, `security.test.ts`, `iso-25010-2023.test.ts` |

---

## 4. Known Operational Boundaries & Future Hardening

- **Real-user Core Web Vitals telemetry (`3.2.1`):** Automated checks enforce payload budgets, SWR headers, and zero layout errors, while live mobile RUM (LCP/INP/CLS) relies on periodic Lighthouse / Vercel Analytics checks rather than CI gating.
- **Distributed edge rate limiting (`3.6.6`):** Vercel Hobby includes one custom edge rate-limiting rule (allocated to `POST /api/ask`). Additional public routes (`/api/v1/*`, `/contribute`, `/admin/auth/callback`) are protected by process-local sliding-window rate limiting (`src/lib/server/rate-limit.ts`) plus hCaptcha on `/contribute`.
- **Optional OpenAPI 3.1 contract (`3.3.2`):** `/api/v1/*` endpoints are documented in [API.md](./API.md) and `/api`; formal OpenAPI generation remains optional if external consumer volume grows.
