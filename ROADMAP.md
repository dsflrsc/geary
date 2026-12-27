# Geary roadmap

Planned and shipped work for Geary. Unshipped items are ideas whose scope, order, and implementation are not yet decided.

## Remaining

### Interactive article components

Explore embedding approved interactive components, such as checklists or calculators, within Markdown articles. Define an authoring format that works with the Milkdown editor, renders accessible components in Geary’s style, and preserves article security. Consider how existing stored article HTML would be updated to support the format.

### Edge protection & scaling follow-ups

- **Additional edge rate limiting (`ENG-SEC-001`):** Vercel Hobby includes 1 custom edge rate-limiting rule (assigned to `POST /api/ask`: `20 req / 60s` per IP → `429`). If Vercel Pro is adopted later, add edge rules for `POST /contribute` and `/admin/auth/callback` alongside the in-process sliding-window limiter (`src/lib/server/rate-limit.ts`) and hCaptcha.
- **Custom domain DNS cutover (`geary.bulsu.tools`):** Point `CNAME geary` → `cname.vercel-dns.com` (DNS-only) once `bulsu.tools` zone access is coordinated.
- **Precomputed directory catalog cache (optional at >2,000 records):** `GET /api/v1/directories` already uses a grouped count query instead of full record hydration; revisit only if `directory_records` grows dramatically.


## Shipped

### Academic Calendar workspace (shipped)

Full-viewport calendar workspace with synchronized sidebar navigation, contextual popovers, expandable search, height-responsive event lanes, mobile swipe & sheet controls, Schedule view, and resource link integration.

### Vercel SSR, hCaptcha & ISO/IEC 25010:2023 compliance baseline (shipped)

Migrated primary hosting to Vercel (`sin1`, `@sveltejs/adapter-vercel`) with edge SWR caching (`s-maxage=60, stale-while-revalidate=300`), replaced Turnstile with server-verified hCaptcha (`src/lib/server/hcaptcha.ts`), published `/llms.txt`, and established the 40-subcharacteristic ISO/IEC 25010:2023 compliance matrix (`docs/ISO_25010_2023_COMPLIANCE.md`) with automated Safety, Compatibility, Capacity, and Self-descriptiveness guardrails (`tests/unit/iso-25010-2023.test.ts`).


### Geary API (shipped)

Public read-only JSON endpoints under `/api/v1` (`directories`, `map`, `calendar`) backed by Turso/Drizzle, with weak `ETag`/`304`, Workers Cache API (`caches.default`), query caps, per-isolate rate limiting, and interactive documentation at `/api`.

### Database (shipped)

Turso (libSQL) + Drizzle ORM schema and migrations (`src/lib/server/db/`, `drizzle/`) replacing static repository files for articles, calendar events, campus map data, and admin users/sessions.

### Admin dashboard (shipped)

Authenticated `/admin` dashboard with GitHub OAuth, RBAC (`admin` / `editor`), Milkdown WYSIWYG article editor, modal academic calendar editor, graphical SVG campus map editor, and user provisioning.

