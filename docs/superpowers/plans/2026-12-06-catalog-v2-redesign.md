# CineVault Catalog v2 Redesign — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove `StorageLocation` (Storage Drives), introduce free-form `format` + `audioSpec` + `rawTitle` backed by live DB facets and a composable Excel Import rule pipeline with saved presets, integrate free TMDB bilingual enrichment (`vi-VN` + `en-US`), and redesign the frontend into a bright **Archival Paper** editorial cinema catalog.

**Architecture:** Modular NestJS REST API with Prisma/PostgreSQL (`Movie`, `MovieCopy`, `ImportPreset`), pure TypeScript composable Excel parser pipeline (`SmartDiscTitleExtractor`, `DelimiterExtractor`, `CustomRegexExtractor`, `Cleaners`) with ReDoS guards, server-side `TmdbModule` auto-detecting v4 Bearer or v3 API key, `@cine-vault/shared` DTO contracts, and Next.js 16 App Router frontend with TanStack Query and bright Archival Paper tokens.

**Tech Stack:** NestJS 11, Prisma 7, PostgreSQL (Neon), ExcelJS, Next.js 16, React 19, Tailwind CSS v4, Radix UI, Vitest, Jest.

**Spec:** [2026-12-06-catalog-v2-redesign-design.md](file:///d:/projects/cine-vault/docs/superpowers/specs/2026-12-06-catalog-v2-redesign-design.md)

## Global Constraints

- Zero hardcoded format options (`4K`, `1080p`, `Remux`, etc.) in filters, forms, or DTO validation.
- Never overwrite non-empty user-curated movie fields during TMDB enrichment unless `overwrite: true` is explicitly passed.
- Bright **Archival Paper** daylight default theme (not dark-first); `Soft Dusk` optional in Settings.
- Core catalog CRUD and Excel import must work even when `TMDB_API_TOKEN` is absent or TMDB is unreachable.
- Never expose `TMDB_API_TOKEN` or log secrets/raw workbook payloads.

## Review Focus

1. **Multi-year movie titles** (`BLADE RUNNER 2049 2017 TỘI PHẠM NHÂN BẢN 4K66G`): trailing/separator year `2017` must be extracted as `releaseYear`, preserving `2049` inside `title`.
2. **ReDoS / malformed custom regex**: patterns > 300 chars, nested quantifiers, or invalid syntax must fail fast with a structured `400` error instead of hanging the Node event loop.
3. **Explicit Excel column precedence**: `SmartDiscTitleExtractor` must never overwrite fields already mapped from separate Excel columns unless `overwriteMapped: true`.
4. **TMDB missing/rate-limited or `overwrite: false`**: existing curated Vietnamese titles/overviews must stay intact when `overwrite: false`, and missing `TMDB_API_TOKEN` must return `503` without breaking catalog/import.
5. **Prisma `MovieCopy.quality` → `format` migration**: SQL migration must rename the column rather than drop/recreate so existing rows retain their format values.

---

### Task 1: Database Schema Migration + Shared Types (`@cine-vault/shared`)

- **Files:** `apps/api/prisma/schema.prisma`, `apps/api/prisma/migrations/20261206150000_catalog_v2_redesign/migration.sql`, `apps/api/scripts/seed-catalog.mjs`, `packages/shared/src/{movies,catalog,index}.ts`
- **Steps:**
  - [ ] Drop `StorageLocation`, rename `MovieCopy.quality` → `format`, add `audioSpec`/`rawTitle`, add TMDB fields on `Movie`, add `ImportPreset` model.
  - [ ] Write SQL migration preserving `quality` → `format`, dropping `storage_locations`, adding new columns and `import_presets` table.
  - [ ] Run `pnpm db:validate`, `pnpm db:deploy`, `pnpm db:generate`.
  - [ ] Update `seed-catalog.mjs` and `@cine-vault/shared` DTOs; run `pnpm build:shared`.

### Task 2: Backend Storage Cleanup + Dynamic Formats & Facets

- **Files:** Delete `apps/api/src/modules/storage-locations/`, update `app.module.ts`, `movies/`, `purchases/`, `exports/`, `dashboard/`
- **Steps:**
  - [ ] Delete `StorageLocationsModule` and all `storageLocation` references.
  - [ ] Update `movies` DTOs, serializer, service, controller (`GET /movies/facets` before `GET /movies/:id`, `format`/`year`/`genre`/`unenriched` filtering, `quality` deprecated alias).
  - [ ] Update `purchases`, `exports`, `dashboard` (`formatBreakdown`, `enrichedMoviesCount`, `distinctFormatsCount`).
  - [ ] Update and run `movies.service.spec.ts` (`pnpm --filter @cine-vault/api test`).

### Task 3: Backend Composable Excel Parser Engine + Flexible Imports + Presets

- **Files:** `apps/api/src/modules/imports/parsers/title-parser.{ts,spec.ts}`, `apps/api/src/modules/imports/dto/`, `imports.{controller,service}.ts`
- **Steps:**
  - [ ] TDD `title-parser.ts` (`SmartDiscTitleExtractor`, `DelimiterExtractor`, `CustomRegexExtractor` with ReDoS checks, Unicode-aware `applyTitleCase`, `parseCurrencyValue`).
  - [ ] Implement `/imports/inspect`, enhanced `/imports/parse` (sheet/header/pipeline/2,000 rows/catalog duplicate warning), `/imports/presets` CRUD, and TMDB-dedup/backfill `/imports/confirm`.
  - [ ] Run `pnpm --filter @cine-vault/api test`.

### Task 4: Backend Free TMDB Enrichment Module (`TmdbModule`)

- **Files:** `apps/api/src/modules/integrations/tmdb/{tmdb.service.ts,tmdb.controller.ts,tmdb.module.ts,tmdb.service.spec.ts,dto/*}`, `apps/api/src/app.module.ts`
- **Steps:**
  - [ ] Implement `TmdbService` (v4 Bearer / v3 `api_key` auto-detect, 8s timeout + retry, `vi-VN` + `en-US` merge, `enrichMovie` respecting `overwrite: false`, bounded `matchBatch`).
  - [ ] Expose `/tmdb/status`, `/tmdb/search`, `/tmdb/movies/:tmdbId`, `/tmdb/match-batch`, `/movies/:id/enrich`.
  - [ ] Write & run `tmdb.service.spec.ts` + `pnpm typecheck:api`.

### Task 5: Frontend Theme, Typography, Chrome Unslop & Core Components

- **Files:** `apps/web/next.config.ts`, `layout.tsx`, `theme/*`, `styles/globals.css`, `components/theme-*`, `components/layout/*`, `components/ui/format-combobox.tsx`, `components/catalog/{movie-poster,tmdb-match-dialog}.tsx`, `lib/api/client.ts`, `hooks/*`
- **Steps:**
  - [ ] Configure `image.tmdb.org` remotePatterns, `Be Vietnam Pro` + `Newsreader` + `JetBrains Mono` fonts, bright `Archival Paper` / `Crisp Studio` / `Soft Dusk` themes + `Cinema Indigo` / `Terracotta` / `Forest Sage` accents.
  - [ ] Declutter `AppShell` (remove Storage Drives, sidebar search, topbar UI Kit & duplicate route title; add TMDB footer attribution) and `PageHeader` (`font-display`).
  - [ ] Build `FormatCombobox`, `MoviePoster`, `TmdbMatchDialog`, and update API client + React Query hooks.

### Task 6: Frontend Screens Redesign (Library, Movie Detail, Dashboard, Settings, Purchases)

- **Files:** `apps/web/src/features/{library,dashboard,settings,purchases}/*`, `apps/web/messages/{en,vi}.json`, `apps/api/src/i18n/{en,vi}/common.json`
- **Steps:**
  - [ ] Redesign `LibraryScreen` (dynamic format chips + year/genre filters + Admin `"Enrich Unenriched"` batch flow), `LibraryGrid` (2:3 poster shelf), `LibraryTable` (thumb + format + audioSpec + quick Enrich), `MovieFormDialog` (`FormatCombobox` + `audioSpec`).
  - [ ] Redesign `MovieDetailScreen` (bright atmospheric backdrop, poster, credits, TMDB Match dialog, Owned Discs table with `rawTitle` tooltip).
  - [ ] Redesign `DashboardScreen` (preserve Admin vs Viewer split, archival summary strip, Recently Added Poster Shelf, dynamic `formatBreakdown`), clean up `SettingsScreen` & `PurchaseDetailScreen`, and update i18n messages.

### Task 7: Frontend Flexible Excel Import Wizard

- **Files:** `apps/web/src/features/imports/{import-screen.tsx,import-pipeline-panel.tsx,import-review-table.tsx}`
- **Steps:**
  - [ ] Step 1: Dropzone + `/imports/inspect` sheet/header/preset selection + raw sample preview.
  - [ ] Step 2: Column mapping + Transform & Extract rules + Save Preset + live 5-row Before → After preview.
  - [ ] Step 3: Filter tabs + inline editable cells + Batch TMDB Enrich with progress bar & ambiguous candidate resolver.
  - [ ] Step 4: Confirmation summary.

### Task 8: Update Tests & Full Verification Suite

- **Files:** `apps/web/src/features/library/library-screen.test.tsx`, `apps/web/src/components/ui/ui.test.tsx`
- **Steps:**
  - [ ] Update & expand tests for dynamic formats, `FormatCombobox`, and removal of storage locations.
  - [ ] Verify zero `storageLocation` references, run `build:shared`, `db:validate`, `db:generate`, `typecheck`, `test`, `lint`, `build:api`, `build:web`, and `format:check`.
