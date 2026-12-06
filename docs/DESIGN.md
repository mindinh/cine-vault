# Personal Movie Library — Technical Design

> Frontend update (2026-12-01): the owner selected Next.js App Router + the existing
> NestJS API for incremental learning. See [UI foundation](UI_FOUNDATION.md) and
> [the current design](superpowers/specs/2026-12-01-ui-foundation-design.md).
> References to a Vite SPA and Cloudflare Pages below are the original proposal;
> the Next.js hosting model must be selected before release. Database architecture
> is unchanged in the UI foundation step.

> Version: 1.0 | Status: Proposed | Companion: [requirements.md](requirements.md)

## 1. Architecture decisions

Use a TypeScript monorepo with a separate React frontend and NestJS REST backend. The backend is a modular monolith with conventional controller/service layers and Prisma for data access. PostgreSQL is the single durable datastore. Avoid infrastructure that is not justified by a personal application.

| Layer | Technology | Rationale |
|---|---|---|
| Web | React, Vite, TypeScript | Lightweight SPA |
| UI | Tailwind CSS, shadcn/ui, Lucide | Responsive, reusable UI |
| Data fetching | TanStack Query | Server state and invalidation |
| Table | TanStack Table | Server-side paging/filtering |
| Forms | React Hook Form + Zod | Client-side UX validation |
| Routing | React Router | SPA navigation |
| API | NestJS, REST, TypeScript | Structured standalone backend |
| Server validation | DTOs, class-validator, class-transformer | Authoritative input checks |
| ORM | Prisma | Typed access, migrations, transactions |
| Database | PostgreSQL (Neon proposed) | Relational model and search |
| Auth | Passport JWT, Argon2id | Owner-only login |
| Excel | ExcelJS | Server-side .xlsx read/write |
| Metadata | TMDB REST API (P1) | Optional enrichment |
| Testing | Jest, Supertest, Vitest | API and frontend tests |
| Tooling | pnpm workspace, ESLint, Prettier | Simple monorepo |
| Hosting | Cloudflare Pages + Render + Neon | Proposed free-tier deployment |
| CI | GitHub Actions | Lint, test, build |

No Redis, message broker, Elasticsearch, vector database, microservices, CQRS or separate repository layer initially. Add these only when measured needs justify them.

## 2. System architecture

```mermaid
flowchart TD
    U[Owner - Desktop or Mobile] --> W[React SPA - Cloudflare Pages]
    W -->|HTTPS REST API / JWT| A[NestJS API - Render]
    subgraph API[Modular Monolith]
      A --> G[Auth Guards / DTO Validation]
      G --> M[Movies / Copies / Purchases]
      G --> I[Import / Export]
      G --> E[TMDB Integration - P1]
      G --> S[Settings / Dashboard / Collections]
      M --> P[Prisma]
      I --> P
      S --> P
      E --> P
    end
    P --> D[(PostgreSQL - Neon)]
    E --> T[TMDB API]
```

Frontend never accesses PostgreSQL directly. Uploaded workbooks are parsed in the API process, then discarded; normalized draft rows are stored temporarily in PostgreSQL so preview/confirm survives process restarts and free-host sleep. TMDB requests go through the backend; poster URLs can be rendered by the browser.

### Backend layering

```text
HTTP Request → Auth Guard → DTO Validation → Controller
  → Application Service → Prisma Service → PostgreSQL
  → Response / Global Exception Filter
```

Controllers manage transport concerns; services own business decisions and transactions. Use dedicated pure utilities for normalization, Excel mapping and duplicate matching. Introduce repositories only if query complexity warrants them.

## 3. Repository layout

```text
movie-library/
├── apps/
│   ├── web/
│   │   ├── src/
│   │   │   ├── app/              # router, providers, layout
│   │   │   ├── components/ui/
│   │   │   ├── features/         # auth, library, purchases, imports, settings
│   │   │   ├── services/         # API client
│   │   │   ├── hooks/
│   │   │   └── utils/
│   │   └── package.json
│   └── api/
│       ├── src/
│       │   ├── modules/
│       │   │   ├── auth/
│       │   │   ├── movies/
│       │   │   ├── copies/
│       │   │   ├── purchases/
│       │   │   ├── imports/
│       │   │   ├── exports/
│       │   │   ├── settings/
│       │   │   ├── dashboard/    # P1
│       │   │   ├── collections/  # P1
│       │   │   ├── watchlist/    # P1
│       │   │   └── integrations/tmdb/  # P1
│       │   ├── common/           # filters, guards, decorators, utilities
│       │   ├── config/
│       │   ├── database/         # PrismaService / PrismaModule
│       │   ├── app.module.ts
│       │   └── main.ts
│       ├── prisma/               # schema, migrations, seed scripts
│       ├── test/
│       └── package.json
├── packages/shared/             # transport types/enums only, if useful
├── .github/workflows/ci.yml
├── pnpm-workspace.yaml
├── package.json
├── requirements.md
├── design.md
└── README.md
```

Typical module: `movies.module.ts`, `movies.controller.ts`, `movies.service.ts`, `dto/`, `movies.service.spec.ts`. Do not share Prisma models directly with the browser; use explicit API response contracts.

## 4. Data model

### Entity relationships

```mermaid
erDiagram
    USER ||--o{ MOVIE : owns
    USER ||--o{ PURCHASE_BATCH : creates
    USER ||--o{ IMPORT_SESSION : starts
    USER ||--o{ STORAGE_LOCATION : defines
    MOVIE ||--o{ MOVIE_COPY : has
    PURCHASE_BATCH o|--o{ MOVIE_COPY : contains
    STORAGE_LOCATION o|--o{ MOVIE_COPY : stores
    IMPORT_SESSION o|--o| PURCHASE_BATCH : creates
    MOVIE ||--o| WATCH_STATE : tracks
    USER ||--o{ COLLECTION : creates
    COLLECTION ||--o{ COLLECTION_ITEM : contains
    MOVIE ||--o{ COLLECTION_ITEM : belongs_to
    MOVIE ||--o| WATCHLIST_ITEM : listed
```

All entities use UUID primary keys unless stated otherwise. `created_at` and `updated_at` are UTC timestamps where applicable; business purchase date is a date without timezone. All owner-scoped operations derive the owner ID from the authenticated session, never from arbitrary client input.

### MVP tables

| Table | Key fields and constraints |
|---|---|
| users | id, email UNIQUE, password_hash, created_at |
| movies | id, owner_id FK, title, original_title?, vietnamese_title?, release_year?, tmdb_id?, poster_path?, overview?, runtime_minutes?, genres (array or JSON), created_at, updated_at; UNIQUE(owner_id, tmdb_id) for non-null TMDB IDs |
| movie_copies | id, owner_id FK, movie_id FK, purchase_batch_id? FK, storage_location_id? FK, catalog_number TEXT?, quality?, edition?, file_size_bytes BIGINT?, relative_path?, price DECIMAL(14,2)?, notes?, created_at, updated_at |
| purchase_batches | id, owner_id FK, purchase_date DATE, seller?, total_price DECIMAL(14,2)?, currency CHAR(3), notes?, source_filename?, created_at, updated_at |
| storage_locations | id, owner_id FK, name, kind?, notes?; UNIQUE(owner_id, name) |
| import_sessions | id, owner_id FK, status, source_filename, source_hash?, worksheet?, mapping JSONB?, draft_rows JSONB?, summary JSONB?, purchase_details JSONB?, revision INT, purchase_batch_id? UNIQUE FK, expires_at, committed_at?, created_at, updated_at |
| refresh_sessions | id, owner_id FK, token_hash, expires_at, revoked_at?, created_at |

`?` means nullable. The import session doubles as the import audit record; a separate logs table is unnecessary for MVP. Remove draft payloads after commit/expiry but keep summary and audit timestamps. A manually added copy may have no batch. Movie records are not automatically deleted when the last copy is removed. Purchase batch deletion is not exposed in MVP.

### P1 tables

| Table | Key fields |
|---|---|
| import_templates | id, owner_id, name, seller?, worksheet?, header_row, mapping JSONB |
| watch_states | movie_id PK/FK, owner_id, status, personal_rating?, is_favorite, last_watched_at? |
| watchlist_items | movie_id PK/FK, owner_id, intention (BUY/WATCH), notes?, created_at |
| collections | id, owner_id, name, description? |
| collection_items | collection_id FK, movie_id FK, position INT; composite PK(collection_id, movie_id) |

Watchlist entries can reference movie metadata without any owned copy. Library default query requires at least one owned copy; the table presents one row per copy, grid view groups by movie.

### Data integrity and search indexes

- Index owner_id and FK columns used for joins; composite indexes on `(owner_id, purchase_date)` for batches and `(owner_id, catalog_number)` for copies.
- Enforce same-owner references using composite foreign keys where practical, plus owner-scoped service queries.
- Use normalized title search keys and PostgreSQL `pg_trgm` GIN indexes when needed. Normalize Unicode, case and Vietnamese diacritics (including đ → d) consistently in application code. Backfill normalized columns via migration. Verify extension availability before deploying.
- Search titles, original/Vietnamese titles and catalog numbers using parameterized queries; no unsafe dynamic SQL.
- Catalog numbers remain text, with natural sorting for digit-only values (length of normalized digit string, then lexicographic comparison); stable ID tie-breaker. Do not cast arbitrary identifiers to integers.
- Store file sizes as BIGINT; serialize them as decimal strings in JSON to avoid precision/serialization issues. Monetary values likewise serialize as decimal strings; aggregate only within the same currency.
- Use DB CHECK constraints for non-negative price/size and valid rating range (1–10); enforce year ranges and allowed enums in DTOs and service rules.
- Do not impose a global uniqueness constraint on movie title/year or catalog number; legitimate duplicate titles and seller-specific identifiers exist.

## 5. REST API contract

Base URL: `/api/v1`. All routes except login, refresh and minimal health require valid owner authentication. Responses use explicit DTOs. List response: `{ items, page, limit, total }`. Error response: `{ code, message, details?, requestId }`.

| Method | Endpoint | Responsibility |
|---|---|---|
| POST | /auth/login | Owner login |
| POST | /auth/refresh | Rotate refresh session; issue access token |
| POST | /auth/logout | Revoke refresh session |
| GET | /auth/me | Current owner |
| GET | /movies | Distinct movie search and metadata |
| POST | /movies | Create metadata (and optional copy atomically) |
| GET/PATCH | /movies/:id | Detail/update metadata |
| DELETE | /movies/:id | Delete only when no dependent copies/history remain |
| GET | /copies | Owned library search, filters, sort, paging |
| POST | /copies | Add a copy of an existing movie |
| PATCH/DELETE | /copies/:id | Edit/remove owned copy |
| GET/POST | /purchases | List/create purchase batches |
| GET/PATCH | /purchases/:id | Detail and edit batch metadata |
| POST | /imports | Upload .xlsx; create draft session and worksheet metadata |
| PUT | /imports/:id/mapping | Set sheet/header/field mappings and generate preview |
| GET | /imports/:id | Retrieve session and paginated preview |
| PATCH | /imports/:id/rows | Apply edits and duplicate decisions; revalidate |
| POST | /imports/:id/confirm | Atomic commit using expected revision |
| GET | /imports | Import history |
| POST | /imports/:id/rollback | Safe undo (P1) |
| GET | /exports/copies.xlsx | Export all matching copy rows |
| GET/POST | /storage-locations | List/create location |
| PATCH/DELETE | /storage-locations/:id | Update/delete unused location |
| GET | /health | Minimal liveness response |
| GET | /tmdb/search | Candidate metadata lookup (P1) |
| POST | /movies/:id/enrich | Apply confirmed TMDB match (P1) |
| GET/PATCH | /movies/:id/watch-state | Watch status/favorites/rating (P1) |
| GET/POST | /watchlist | List/add watchlist items (P1) |
| DELETE | /watchlist/:movieId | Remove item (P1) |
| GET/POST | /collections | List/create collections (P1) |
| PATCH/DELETE | /collections/:id | Update/delete collection (P1) |
| PUT | /collections/:id/items | Replace ordered collection membership (P1) |
| GET | /dashboard/summary | Aggregated metrics (P1) |

### Example library request

```http
GET /api/v1/copies?search=interstellar&quality=4K&sortBy=catalogNumber&sortOrder=asc&page=1&limit=20
Authorization: Bearer <access-token>
```

```json
{
  "items": [{
    "id": "copy-uuid",
    "movieId": "movie-uuid",
    "title": "Interstellar",
    "releaseYear": 2014,
    "catalogNumber": "0012",
    "quality": "4K",
    "edition": "Theatrical",
    "purchaseDate": "2026-11-30",
    "price": "25000.00",
    "currency": "VND"
  }],
  "page": 1,
  "limit": 20,
  "total": 1
}
```

Whitelist sortable fields; default page size 25, maximum 100. Return 400 for invalid input, 401 for invalid authentication, 404 for missing/inaccessible resources, 409 for stale import revisions or business conflicts, 413 for oversized uploads, 429 for rate limits and 500 for unexpected errors. API documentation via Swagger; protect or disable docs in production.

## 6. Excel import design

### State machine

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> READY: map and validate
    READY --> READY: edits / revalidation
    READY --> COMMITTED: atomic confirmation
    DRAFT --> EXPIRED
    READY --> EXPIRED
    COMMITTED --> ROLLED_BACK: safe undo P1
```

A failed transaction leaves session READY so the owner can resolve/retry. Record failed attempt diagnostics without logging private row data. Session expiry default 24 hours; purge drafts on subsequent requests or a scheduled cleanup when available. Do not delete audit metadata for committed sessions.

### Sequence

```mermaid
sequenceDiagram
    participant W as Web
    participant I as Import Service
    participant D as PostgreSQL
    W->>I: Upload workbook
    I->>I: Validate and parse bounded worksheet data
    I->>D: Save draft cells / worksheet metadata
    I-->>W: Session ID and headers
    W->>I: Mapping and purchase details
    I->>D: Load draft and candidate copies
    I->>I: Normalize, validate and detect duplicates
    I->>D: Save preview / revision
    I-->>W: Row statuses and candidate matches
    W->>I: Row decisions and expected revision
    I->>D: Save decisions and revalidate
    W->>I: Confirm import with revision
    I->>D: Transaction: lock owner/session, revalidate, create batch/movies/copies, mark committed
    D-->>I: Commit result
    I-->>W: Batch ID and summary
```

### Processing details

- Accept .xlsx only initially; enforce content/type checks and compressed/uncompressed resource limits to reduce zip-bomb risk. Reject encrypted or unsupported workbooks; never execute macros or formula code. Use available cached formula values only or flag for review.
- Preserve formatted catalog-number text where possible. If a numeric Excel cell has already lost leading zeros, do not invent them.
- Persist bounded raw cell snapshots until mapping is complete; use the same `draft_rows` JSONB field with an explicit schema/version or a separate JSONB draft payload. Store only required mapped values after mapping.
- Normalize Unicode, trim whitespace, normalize quality aliases (2160p → 4K), parse explicit file-size units and validate year/price. Unknown values remain null rather than fabricated.
- Assign row statuses VALID, INVALID, DUPLICATE, NEEDS_REVIEW, SKIPPED. A row includes source row number, normalized values, errors, candidate matches and selected action.
- Fetch exact candidate groups in bulk by normalized keys/TMDB IDs; fuzzy title matching is optional and advisory. Limit candidate list and avoid N+1 DB calls.
- Supported decisions: CREATE_MOVIE_AND_COPY, LINK_MOVIE_ADD_COPY, SKIP. Updating existing metadata is a separate explicit operation.
- Confirmation locks the owner row and session row in consistent order, rechecks ownership and duplicate decisions, then writes batch/copies and session result in one transaction. Other copy creation operations follow the same owner lock convention. Use database constraints as a final safety net.
- Check COMMITTED before attempting another write; repeated confirmation returns the original result. Stale revision or new conflicts return 409 and require updated preview. No external API calls inside the transaction.
- Rollback (P1) removes only copies created by that import and unused movies created by it, using provenance and revision/edit checks. Preserve the audit record; refuse undo if dependencies or subsequent edits exist. Add provenance fields and rollback tests before enabling this feature.
- Export with ExcelJS; write user-controlled values as literal strings, not formulas. Export all filtered rows, not merely the visible page.

## 7. Authentication and security

- Provision the single owner through a protected CLI/seed workflow; no public signup. Password hash uses Argon2id. Never hardcode credentials.
- Short-lived access JWT (proposed 15 minutes) kept in frontend memory; refresh tokens are opaque random values, hashed in DB and rotated on use (proposed 7-day lifetime).
- Production FE/API should use same-site custom domains where feasible, or a same-origin reverse proxy for refresh cookies. Set HttpOnly, Secure and appropriate SameSite; validate Origin for cookie-based auth endpoints. Cross-site default provider domains can block third-party cookies. For zero-cost initial deployment without compatible domains/proxy, use access-token-only memory sessions and require re-login on reload/expiry; do not silently store long-lived tokens in localStorage.
- Apply global guards, DTO whitelisting, CORS exact origin allowlist, Helmet, request-size limits and login rate limiting. In-memory rate limiter is acceptable for single-instance MVP, not a guarantee across restarts.
- Use TLS, least-privilege database role, protected environment secrets, request IDs and sanitized logging. Do not log passwords, tokens, workbook contents or full local file paths.
- Use `DATABASE_URL` for runtime connection and a separate migration URL where the provider/Prisma version requires it. Confirm pooling and connection limits.

## 8. Frontend design

Feature folders own screens, components, hooks and API adapters. TanStack Query owns remote data; React local state owns UI state. Introduce Zustand only if shared UI state becomes hard to manage.

| Screen | Key design |
|---|---|
| Library | Search debounce ~300 ms, URL-backed filters/sort/page, table with copy-level rows, mobile list layout |
| Movie detail | Metadata panel, owned copies and purchase links, separate copy edit form |
| Purchases | Batch table, detail drawer/page, import entry point |
| Import wizard | Stepper, mapping dropdowns, row status filters, issue resolution, explicit confirm |
| Settings | Account, storage labels, export and backup guidance |
| Dashboard/Grid/Watchlist | P1 additions, lazy loaded where useful |

Use loading, empty and error states. Show cold-start/retry feedback without indefinite spinners. Invalidate relevant query keys after mutations; do not optimistically report successful imports before the API confirms.

## 9. TMDB integration (P1)

Backend adapter searches by title and optional release year; return a small ranked candidate set. Owner confirms ambiguous matches. Store TMDB ID and selected metadata; do not overwrite manually curated fields without consent. Cache stored metadata and refresh explicitly; handle rate limits/timeouts with bounded retries. Core imports must remain independent of TMDB availability. Include required TMDB attribution and verify current API terms before release.

## 10. Deployment and operations

| Environment | FE | BE | DB |
|---|---|---|---|
| Local | Vite dev server | NestJS watch mode | Local PostgreSQL or dedicated dev DB |
| Production | Cloudflare Pages | Render web service | Neon PostgreSQL |

Use a supported Node.js LTS release, pinned package manager and lockfile. Configure build commands for workspace-specific builds; NestJS binds to provider PORT and `0.0.0.0`. Configure SPA fallback for frontend routes. Run migrations as a controlled deployment step (or manually from CI/local secure environment if free host does not support release commands). Never run destructive schema resets against production.

Example environment variables (names only):

```dotenv
# API
NODE_ENV=production
PORT=3000
DATABASE_URL=
DIRECT_DATABASE_URL=
JWT_ACCESS_SECRET=
CORS_ORIGINS=
TMDB_API_TOKEN=
IMPORT_MAX_BYTES=10485760
IMPORT_MAX_ROWS=5000
# Web (public)
VITE_API_BASE_URL=
```

CI: frozen dependency install → lint → typecheck → unit tests → integration tests against disposable PostgreSQL → build FE/BE → deploy on approved main branch. Use `pg_dump`/`pg_restore` for manual backups, encrypt backups at rest and test restore into a separate database. Excel export is useful for portability but not a complete system backup.

**Free-tier constraints:** Hosting choices are proposed, not verified live in this design. Confirm quotas, cold-start behavior, database sleep, build limits and any charges before deployment. Do not rely on local Render filesystem for persistence. Keep file uploads bounded and avoid continuous background workers in MVP.

## 11. Testing strategy

| Level | Coverage |
|---|---|
| Unit | Normalization, accent-insensitive search keys, catalog sort, mapping, duplicate rules, money/size conversion |
| API integration | Auth, owner scope, CRUD, paging/filtering, upload limits, invalid workbook, import transaction rollback |
| Concurrency | Repeated confirmation, stale revision, concurrent imports/manual copy creation |
| Frontend | Form validation, filter state, import decisions, error/loading states |
| E2E | Login → import → search → purchase detail → export |
| Performance | Warm search on 10k copies, import 5k rows within configured resource limits |
| Operations | Migration on empty DB, backup and restore, deployment smoke test |

## 12. Implementation order

1. Bootstrap workspace, NestJS, Vite, PostgreSQL and Prisma; CI baseline.
2. Implement owner authentication, guards, validation, exception filter and health endpoint.
3. Build movie/copy/purchase/storage schema and CRUD; implement searchable library.
4. Implement Excel import session, mapping, preview, duplicates, transaction and export.
5. Complete P0 QA, responsive UI, deployment and backup/restore.
6. Add TMDB, watch status, watchlist, collections, dashboard and safe rollback as P1.

## 13. Decisions to validate before implementation

- Real Excel layout and catalog number scope; current mapping is provisional.
- Exact frontend/backend auth domain arrangement; free provider domains may require a same-origin proxy or simplified re-login flow.
- Actual provider limits and supported PostgreSQL extensions.
- Whether purchase totals or item prices are the source of truth; do not double count both in dashboard.
- Exact rollback retention and provenance policy before P1.
- This is an architecture/design specification, not implemented or benchmarked software.
