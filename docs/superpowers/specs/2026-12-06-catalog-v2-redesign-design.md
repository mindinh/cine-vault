# CineVault Catalog v2 Redesign — Specification

> Date: 2026-12-06 | Status: Draft for Approval | Scope: Catalog Schema, Flexible Excel Import, TMDB Enrichment, Bright Archival Paper UI

---

## 1. Intent & Why

CineVault is a personal movie archive for tracking physical discs and single-archive owned copies consolidated from seller Excel purchase lists. Seller lists frequently pack multiple attributes into a single cell (for example: `B7074.OTHER MOMMY 2026 NGƯỜI MẸ BÓNG TỐI 2D25G (TRUE-HD 7.1.4 DOLBY ATMOS)`), while the current MVP assumes separated Excel columns, hardcoded streaming/rip quality presets (`4K`, `1080p`, `Remux`, `WEB-DL`), and multi-drive storage management (`StorageLocation`).

This redesign aligns the product around four integrated outcomes:

1. **Remove Storage Drives (`StorageLocation`)**: Because movies are stored on physical discs / a single archive without managing separate drives, remove `StorageLocation` completely across Prisma, NestJS, shared DTOs, and Next.js UI.
2. **Flexible Formats & Composable Excel Import Pipeline**: Replace hardcoded format lists with free-form `format` and `audioSpec` fields backed by live database facets, and build a flexible Excel import wizard supporting sheet/header selection, column mapping, toggleable extraction/cleaning functions (Smart Disc Title Parser, Delimiter split, Named Regex), saved seller presets, and inline editable review.
3. **Free TMDB Metadata Enrichment**: Integrate TMDB REST API (`vi-VN` + `en-US` merged) to populate posters, backdrops, localized/original titles, overviews, genres, runtime, ratings, director, and top cast — usable both in batch during Import Review and individually/in batch from Library & Movie Detail.
4. **Unslop UI/UX ("Archival Paper")**: Replace the default Slate/Blue SaaS admin look with a bright, airy editorial cinema catalog (**Archival Paper** light default, never dark-first), poster-first browsing, refined Vietnamese typography, and decluttered navigation.

### Non-Goals

- Filesystem or optical-drive scanning, media playback, or video streaming.
- LLM-based title parsing in v1 (deterministic rules + optional custom delimiter/regex cover seller variations with zero external parsing latency/cost).
- Requiring production hosting before obtaining or using a TMDB developer API token (works locally with `TMDB_API_TOKEN` in `.env.local`).

### Anti-Goals

- Hardcoding format options (`4K`, `1080p`, `Remux`, etc.) in filters, forms, or DTO validation.
- Silently overwriting user-edited movie metadata during TMDB enrichment without explicit consent.
- Heavy dark-only UI or Slate/Blue pill-button SaaS dashboard templates.
- Blocking manual movie CRUD, search, or Excel import when `TMDB_API_TOKEN` is missing or TMDB is unreachable.

---

## 2. Approaches Considered & Selected

| Approach                                      | Summary                                                                                                                                                                                                                                                             | Trade-offs                                                                                                                              | Decision     |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| **A. Visual Rule Pipeline + Dynamic Facets**  | Free-form `format` + `audioSpec` + `rawTitle`, live DB facets (`GET /movies/facets`), Excel sheet/header inspection, toggleable Smart Disc Title Parser + Custom Delimiter/Regex + Cleaners, saved `ImportPreset`s, inline editable preview, and batch TMDB enrich. | Slightly richer Step 2/3 import UI, but handles any seller workbook layout and any disc format forever without code changes.            | **Selected** |
| **B. Fixed Smart Parser + Manual Edits Only** | Dynamic facets + TMDB enrich, with only a single fixed Smart Parser toggle and manual row edits.                                                                                                                                                                    | Faster initial build (~30% less import UI), but breaks down when a seller uses an unexpected delimiter or column layout.                | Rejected     |
| **C. LLM-Assisted Row Parsing**               | Send raw title strings to an external LLM (e.g. Gemini Flash) to return structured JSON.                                                                                                                                                                            | Handles messy free-form strings, but adds external API dependency, slower batch latency, and inconsistent format naming across imports. | Rejected     |

---

## 3. Part 1 — Remove Storage Drives (`StorageLocation`)

### 3.1 Prisma Schema & Migration (`apps/api/prisma/schema.prisma`)

- **Drop** model `StorageLocation` (`storage_locations` table).
- **Modify** `MovieCopy`:
  - Remove `storageLocationId`, `@@index([storageLocationId])`, and `storageLocation` relation.
  - Rename `quality String?` → `format String?` via SQL `ALTER TABLE movie_copies RENAME COLUMN quality TO format` so any existing rows preserve their values.
  - Add `audioSpec String? @map("audio_spec")` and `rawTitle String? @map("raw_title")`.
  - Keep `fileSizeMb Int? @map("file_size_mb")` as an optional nullable column in DB (not exposed as a storage drive metric; hidden in UI unless populated — _our call_).

### 3.2 Backend Removals & Updates (`apps/api/src`)

- Delete `apps/api/src/modules/storage-locations/` and unregister `StorageLocationsModule` from `apps/api/src/app.module.ts`.
- Remove all `storageLocation` / `storageLocationId` / `storageLocationName` joins, filters, and fields from:
  - `modules/movies/movies.service.ts`, `movie.serializer.ts`, `dto/create-movie.dto.ts`, `dto/create-copy.dto.ts`
  - `modules/purchases/purchases.service.ts`
  - `modules/imports/imports.service.ts`, `dto/confirm-import.dto.ts`
  - `modules/exports/exports.service.ts` (replace `Quality`/`Storage` columns with `Format`, `Audio Spec`, and optional `Raw Title`)
- Update `modules/dashboard/dashboard.service.ts` & `DashboardSummaryDto`:
  - Remove `totalStorageGb` and `storageLocations` queries.
  - Replace `qualityBreakdown` with `formatBreakdown: Array<{ format: string; count: number }>`.
  - Add `enrichedMoviesCount: number` (movies with `tmdbId != null` or `posterUrl != null`) and `distinctFormatsCount: number`.

### 3.3 Shared Types & Frontend Removals

- **`packages/shared/src/`**:
  - Remove `StorageLocationDto` from `catalog.ts` and `index.ts`.
  - Update `MovieCopyDto` (`movies.ts`) and `PurchaseBatchCopyDto` (`catalog.ts`): remove `storageLocationId` and `storageLocationName`; rename `quality` → `format`; add `audioSpec: string | null` and `rawTitle: string | null`.
- **`apps/web/src/`**:
  - Remove `useStorageLocationsQuery`, `useStorageLocationMutations`, and API client calls (`fetchStorageLocations`, `createStorageLocation`, `deleteStorageLocation`) from `hooks/use-catalog.ts` and `lib/api/client.ts`.
  - Remove all Storage Drives sections, filters, table columns, and dialog inputs from:
    - `components/layout/app-shell.tsx` (remove `Storage Drives` sidebar collapsible list)
    - `features/dashboard/dashboard-screen.tsx` (remove Storage stat card & Storage Overview panel)
    - `features/settings/settings-screen.tsx` (remove `#storage` card and delete confirm dialog)
    - `features/library/library-screen.tsx`, `library-table.tsx`, `library-grid.tsx`, `movie-detail-screen.tsx`, `movie-form-dialog.tsx`
    - `features/purchases/purchase-detail-screen.tsx`
    - `features/imports/import-screen.tsx`
  - Update unit/component tests (`library-screen.test.tsx`, etc.) and i18n bundles (`apps/web/messages/{en,vi}.json`, `apps/api/src/i18n/{en,vi}/common.json`).

---

## 4. Part 2 — Flexible Formats & Composable Excel Import Pipeline

### 4.1 Dynamic Formats (Zero Hardcoding)

- **New endpoint `GET /api/v1/movies/facets`:**
  - Queries distinct non-null `MovieCopy.format` values with counts (ordered by count desc, then alphabetical), distinct `Movie.releaseYear` values (desc), and distinct `Movie.genres` values.
  - Response shape: `{ formats: Array<{ value: string; count: number }>; years: number[]; genres: string[] }`.
- **Filtering (`GET /api/v1/movies`, `GET /api/v1/exports/copies.xlsx`, & `ListMoviesQueryDto`):**
  - Replace `quality` filter param with `format` (case-insensitive exact match on `copies.some.format`). Also accept `quality` as a backwards-compatible query alias mapped to `format` if provided (_our call_).
  - Also support optional `year` (`Int`) and `genre` (`String`) query filters in `ListMoviesQueryDto`, `MoviesService.buildWhereInput`, and `ExportsService` (_our call_, putting the `/movies/facets` `years` and `genres` arrays to direct use).
  - Library toolbar renders an `"All"` chip plus dynamic chips for top formats returned by `/movies/facets` (up to 5 inline), a searchable Select/Combobox when more than 5 formats exist, and compact optional `Year` / `Genre` filter dropdowns populated from `/movies/facets`.
- **Create / Edit Movie & Copy Forms (`movie-form-dialog.tsx`, `movie-detail-screen.tsx`):**
  - Replace hardcoded `<Select>` (`4K`, `1080p`, `Remux`, `WEB-DL`) with a **Format Combobox** (shows existing DB formats as suggestions while allowing arbitrary custom strings like `2D 25G`, `4K UHD 66G`, `3D ISO`, `DVD-9`) and a free-text **Audio / Spec** input (`audioSpec`).

### 4.2 Import Preset Model (`schema.prisma`)

Add `ImportPreset` so owner-defined seller mappings and extraction rules persist across imports:

```prisma
model ImportPreset {
  id        String   @id @default(uuid()) @db.Uuid
  ownerId   String   @map("owner_id")
  name      String
  vendor    String?
  config    Json
  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")

  @@unique([ownerId, name])
  @@index([ownerId])
  @@map("import_presets")
}
```

`config` JSON contract (`ImportPipelineConfig`):

```ts
export interface ImportExtractorConfig {
  smartDiscTitle: {
    enabled: boolean;
    sourceKey: 'title' | string; // defaults to mapped title column
    extractCatalogNumber: boolean;
    extractReleaseYear: boolean;
    extractVietnameseTitle: boolean;
    extractFormat: boolean;
    extractAudioSpec: boolean;
    extractEdition: boolean;
    overwriteMapped: boolean; // default false: explicit Excel columns always win
  };
  delimiterSplit?: {
    enabled: boolean;
    sourceHeader: string;
    delimiter: string; // e.g. '|', '-', '/', '.'
    targets: Array<ImportColumnKey | null>; // segment index -> target field
  };
  customRegex?: {
    enabled: boolean;
    sourceHeader: string;
    pattern: string; // named capture groups: (?<catalogNumber>...), (?<title>...), etc.
  };
}

export interface ImportCleanerConfig {
  trimWhitespace: boolean; // default true
  normalizeTitleCase: boolean; // default true (Unicode-aware for ALL CAPS Vietnamese)
  normalizeCurrency: boolean; // default true ('25k' -> 25000, '25.000đ' -> 25000)
}

export interface ImportPresetConfig {
  sheetName?: string;
  headerRow: number; // 1-based, auto-detected by inspect
  mapping: ImportMapping;
  extractors: ImportExtractorConfig;
  cleaners: ImportCleanerConfig;
}
```

### 4.3 Composable Parser Engine (`apps/api/src/modules/imports/parsers/`)

Pipeline execution order per row:

1. **Direct Column Mapping:** Read values from mapped headers (`title`, `originalTitle`, `vietnameseTitle`, `releaseYear`, `catalogNumber`, `format`, `audioSpec`, `edition`, `price`, `fileSizeMb`, `notes`). Capture `rawTitle` from the mapped `title` column before any transformation.
2. **Optional `DelimiterExtractor`:** If enabled, split `sourceHeader` by `delimiter` and populate empty target fields (or overwrite if configured).
3. **Optional `CustomRegexExtractor`:** If enabled, execute named-group regex against `sourceHeader` and map recognized group names (`catalogNumber`, `title`, `originalTitle`, `vietnameseTitle`, `releaseYear`, `format`, `audioSpec`, `edition`) into empty target fields.
   - **ReDoS Safety Guards:** Reject patterns > 300 chars or containing nested quantifiers; validate regex compilation upfront and return structured `400 Bad Request` (`INVALID_REGEX`) with readable feedback; cap input cell text at 500 chars during matching.
4. **Optional `SmartDiscTitleExtractor`:** Runs on the `title` string (default enabled) and extracts missing fields according to per-field toggles without overwriting explicitly mapped columns (unless `overwriteMapped: true`):
   - **Step A — Leading Catalog Code:** Match `^([A-Z]{1,4}\d{2,6}|[A-Z0-9]{2,8})\s*[.\-:]\s*` (e.g. `B7074.`) → `catalogNumber`.
   - **Step B — Parenthetical / Bracketed Groups `(...)` / `[...]`:**
     - Classify audio/HDR tokens (`TRUE-?HD`, `ATMOS`, `DTS(?:-?HD)?`, `DD\+?`, `LPCM`, `AAC`, `5\.1`, `7\.1(?:\.\d)?`, `DOLBY`, `VISION`, `HDR10\+?`) → `audioSpec`.
     - Classify edition/language tags (`EXTENDED`, `UNRATED`, `IMAX`, `DIRECTOR'?S?\s*CUT`, `STEELBOOK`, `REMASTERED`, `CRITERION`, `THUY[EẾ]T\s*MINH`, `PH[UỤ]\s*[ĐD][EỀ]`, `VIETSUB`) → `edition`.
     - Remaining unknown bracketed tags are preserved in `notes` or left unstripped if ambiguous so data is never silently lost.
   - **Step C — Flexible Format Tokens:** Detect disc/video format tokens near the end or standalone:
     - Compact disc shorthand: `\b(2D|3D|4K|UHD)\s*(25G|50G|66G|100G)\b` (e.g., `2D25G` → normalized display `2D 25G`, `4K66G` → `4K 66G`, `3D50G` → `3D 50G`).
     - Disc/media tokens: `\b(BD-?(?:25|50|66|100)|DVD-?[59]|4K\s*UHD|UHD|2160P|1080P|720P|REMUX|BLU-?RAY|WEB-?DL|WEBRIP|ISO)\b` → `format` (normalized spacing/casing, e.g. `2160p` → `4K` or preserved flexibly).
   - **Step D — Release Year:** Match `\b(19\d{2}|20\d{2})\b`. When multiple 4-digit years appear (e.g. `BLADE RUNNER 2049 2017 ...`), pick the trailing/boundary year separating the original and localized title rather than the first number inside the title.
   - **Step E — Split `title` vs `vietnameseTitle`:**
     - If a release year split the string into left and right segments: left → `title`, right → `vietnameseTitle` (if non-empty and contains letters).
     - Else if explicit separator (`-`, `/`, `|`) divides ASCII and Vietnamese-diacritic segments: split accordingly.
     - Else if a clear transition from ASCII words to Vietnamese-diacritic words exists: split at the first Vietnamese-diacritic word boundary.
   - **Step F — Confidence & Warnings:** Assign `parseConfidence: 'high' | 'medium' | 'low'` and `parseWarnings: string[]` (e.g. `'missing_year'`, `'ambiguous_format'`, `'no_vietnamese_title'`, `'unparsed_tokens'`) so Step 3 Review can highlight rows needing a glance.
5. **Cleaners:**
   - `normalizeTitleCase`: Only converts strings that are all-uppercase (or all-lowercase) into Unicode-aware Title Case (preserving Vietnamese diacritics like `NGƯỜI MẸ BÓNG TỐI` → `Người Mẹ Bóng Tối`) while leaving intentionally mixed-case titles untouched.
   - `normalizeCurrency`: Parses `25k` → `25000`, `25.000đ` / `25,000 VND` → `25000`.
   - `trimWhitespace`: Collapses repeated internal spaces and trims ends.

#### Concrete Trace on Example Input

Input cell (`title`):
`'B7074.OTHER MOMMY 2026 NGƯỜI MẸ BÓNG TỐI 2D25G (TRUE-HD 7.1.4 DOLBY ATMOS)'`

- `rawTitle`: `'B7074.OTHER MOMMY 2026 NGƯỜI MẸ BÓNG TỐI 2D25G (TRUE-HD 7.1.4 DOLBY ATMOS)'`
- `catalogNumber`: `'B7074'`
- `audioSpec`: `'TRUE-HD 7.1.4 DOLBY ATMOS'`
- `format`: `'2D 25G'`
- `releaseYear`: `2026`
- `title`: `'Other Mommy'`
- `vietnameseTitle`: `'Người Mẹ Bóng Tối'`
- `parseConfidence`: `'high'`, `parseWarnings`: `[]`

### 4.4 Import API Endpoints (`apps/api/src/modules/imports/`)

- `POST /api/v1/imports/inspect`: Accepts `{ fileName, fileBase64, sheetName?, headerRow? }`. Returns `{ fileName, sheetNames, activeSheet, detectedHeaderRow, headers, sampleRows }` (first 8 rows, raw cell text, no DB side effects). Auto-detects the first non-empty row with >= 2 populated cells as `detectedHeaderRow` (handles title banners in row 1–3 of seller spreadsheets).
- `POST /api/v1/imports/parse`: Accepts `{ fileName, fileBase64, sheetName?, headerRow?, mapping?, pipelineConfig? }`. Parses up to **2,000 rows** (increased from 501; _our call_), matches duplicates against existing `Movie`s (by normalized `title`/`vietnameseTitle` + `releaseYear`) and flags exact `catalogNumber` collisions as warnings, and returns `ParseImportResponseDto`.
- `GET /api/v1/imports/presets`, `POST /api/v1/imports/presets`, `DELETE /api/v1/imports/presets/:id`: CRUD for owner-scoped `ImportPreset`s.
- `POST /api/v1/imports/confirm`: Persists `PurchaseBatch`, new/linked `Movie`s, `MovieCopy`s (`format`, `audioSpec`, `rawTitle`, `catalogNumber`, `edition`, `price`, `notes`), and `ImportRecord` inside one Prisma transaction.
  - **TMDB Deduplication & Backfill during Confirm (_our call_):** If a row has an enriched `tmdbId` from Step 3 and no `matchedMovieId` yet, check `(ownerId, tmdbId)` for an existing `Movie` before creating a new one (prevents duplicate movies when seller title spelling differs from an existing library entry). When linking to an existing `Movie` (`matchedMovieId` or `tmdbId` hit) and the row carries Step 3 TMDB metadata, backfill only empty fields (`overwrite: false` semantics) and set `tmdbId`/`enrichedAt` without overwriting curated fields.

---

## 5. Part 3 — Free TMDB Metadata Enrichment

### 5.1 Configuration & Authentication

- Backend reads `TMDB_API_TOKEN` (or fallback `TMDB_API_KEY`) via `ConfigService` from `.env.local` / environment.
- **Auto-detect token format:**
  - If token contains `.` (JWT v4 Read Access Token): send header `Authorization: Bearer <token>`.
  - Otherwise (v3 32-char hex API key): append `?api_key=<token>` query param.
- Token is **never** sent to the frontend or logged.
- If unconfigured, `GET /api/v1/tmdb/status` returns `{ configured: false }`, and search/enrich endpoints return `503 ServiceUnavailableException` with a clear i18n message while manual catalog and Excel import continue working uninterrupted.

### 5.2 Prisma Schema Additions on `Movie`

Add nullable enrichment columns to `Movie`:

- `tmdbId Int? @map("tmdb_id")`
- `imdbId String? @map("imdb_id")`
- `posterUrl String? @map("poster_url")`
- `backdropUrl String? @map("backdrop_url")`
- `tmdbRating Float? @map("tmdb_rating")`
- `director String?`
- `cast String[] @default([])`
- `enrichedAt DateTime? @map("enriched_at")`
- Add `@@index([ownerId, tmdbId])`.

### 5.3 Backend `TmdbModule` (`apps/api/src/modules/integrations/tmdb/`)

- **`GET /api/v1/tmdb/status`**: `{ configured: boolean }`.
- **`GET /api/v1/tmdb/search?query=...&year=...`**: Calls TMDB `/3/search/movie` (`language=vi-VN` + fallback/merge if needed), ranks candidates by exact year match + title similarity, returns top 5 `TmdbCandidateDto` (`tmdbId`, `title`, `originalTitle`, `releaseYear`, `overview`, `posterUrl` using `https://image.tmdb.org/t/p/w342`, `tmdbRating`).
- **`GET /api/v1/tmdb/movies/:tmdbId`**: Fetches `/3/movie/:id?language=vi-VN&append_to_response=credits,external_ids` and `/3/movie/:id?language=en-US` in parallel to produce a rich bilingual payload:
  - `title` (English/international title when `en-US` differs or `originalTitle`), `vietnameseTitle` (from `vi-VN` title if different or accented), `originalTitle`, `releaseYear`, `overview` (prefers `vi-VN` if non-empty, falls back to `en-US`), `genres`, `runtimeMinutes`, `posterUrl` (`w500`), `backdropUrl` (`w1280`), `tmdbRating`, `imdbId`, `director` (first `Director` in `credits.crew`), `cast` (top 5 `credits.cast` names).
- **`POST /api/v1/movies/:id/enrich`**: Body `{ tmdbId: number; overwrite?: boolean }` (default `overwrite: false`). When `overwrite: false`, only populates empty fields (`overview`, `genres`, `runtimeMinutes`, `releaseYear`, `vietnameseTitle`, `originalTitle`, `posterUrl`, `backdropUrl`, `tmdbRating`, `imdbId`, `director`, `cast`) while always updating `tmdbId` and `enrichedAt`. Recomputes `normalizedSearchText`.
- **`POST /api/v1/tmdb/match-batch`**: Body `{ items: Array<{ rowNumber: number; title: string; vietnameseTitle?: string | null; releaseYear?: number | null }> }` (max 25 items per call). Searches TMDB with bounded concurrency (5 concurrent requests, 8s timeout, 1 retry on 429/5xx) and returns per-row `{ rowNumber, status: 'exact' | 'ambiguous' | 'not_found', selected?: TmdbDetailDto, candidates: TmdbCandidateDto[] }`. Frontend chunks larger imports into batches of 20 with a live progress bar.
- **Library Batch Enrichment (_our call_):** In addition to Import Review Step 3, Library includes an Admin-only **"Enrich Unenriched"** action (`POST /api/v1/movies/enrich-batch` or client orchestration over `GET /movies?unenriched=true` + `match-batch` + `POST /movies/:id/enrich` with `overwrite: false`). Exact matches auto-apply; `ambiguous` and `not_found` movies are flagged for manual matching via the row/detail `"Match TMDB"` dialog.

### 5.4 Next.js Image Config & Attribution

- Update `apps/web/next.config.ts` with `images: { remotePatterns: [{ protocol: 'https', hostname: 'image.tmdb.org', pathname: '/t/p/**' }] }`.
- Include subtle TMDB attribution in the workspace footer (_"Metadata & posters provided by TMDB."_).

---

## 6. Part 4 — Unslop UI/UX ("Archival Paper" Bright Editorial Cinema Vault)

### 6.1 Brightness, Palette & Surface Themes (`tokens.css`, `theme-provider.tsx`, `theme-controls.tsx`)

To keep the app bright, readable, and archival rather than dark or SaaS-generic:

- **Default Surface Theme — `Archival Paper` (`paper`):**
  - `--cv-canvas`: `#F7F4EE` (warm daylight paper)
  - `--cv-surface`: `#FFFFFF` (crisp elevated card/table)
  - `--cv-warm`: `#EFEAE1` (secondary strip / shelf recess)
  - `--cv-border`: `#E4DDD2` / `--cv-border-strong`: `#D4C9B9`
  - `--cv-foreground`: `#1C1917` (warm ink charcoal)
  - `--cv-muted`: `#67605A`
- **Alternative Surface Themes (Settings):**
  - `Crisp Studio` (`studio`): cool daylight (`#F8F9FB` canvas, `#FFFFFF` surface, `#E5E9F0` border).
  - `Soft Dusk` (`dusk`): optional low-glare slate (`#1B1E24` canvas, `#232730` surface, `#E7E5E4` text — soft dusk, never harsh `#000`).
- **Accent Palettes (Settings):**
  - Default `Cinema Indigo` (`#25467A` primary, `#1D3761` hover, `#EDF2FA` soft, `#C3D2EA` border).
  - `Terracotta` (`#B54D2B` primary, `#963D20` hover, `#FDF1EC` soft).
  - `Forest Sage` (`#1F6B52` primary, `#185440` hover, `#ECF7F2` soft).

### 6.2 Typography (`apps/web/src/app/layout.tsx`)

- **Sans / UI:** `Be Vietnam Pro` (`--font-sans`, subsets `['latin', 'vietnamese']`) — sharper Vietnamese diacritic legibility than `Inter`.
- **Editorial Display:** `Newsreader` (`--font-display`, subsets `['latin', 'vietnamese']`) — used selectively for page titles (`PageHeader`), movie detail headings, and typographic poster sleeve fallbacks.
- **Technical Monospace:** `JetBrains Mono` (`--font-mono`) — catalog numbers (`B7074`), release years, disc formats (`2D 25G`), audio specs, and VND prices.

### 6.3 Chrome & Layout Decluttering (`app-shell.tsx`, `button.tsx`, `library-screen.tsx`)

- Switch default button geometry from pervasive `shape="pill"` to crisp `rounded-control` (`8px`); reserve pill geometry strictly for compact filter chips and inline metadata tags.
- Remove the `UI Kit` link from the top header bar (the `/ui-kit` route stays accessible directly by URL).
- Remove the redundant `SearchInput` from the Sidebar (Library has primary search; other pages don't need a competing sidebar search bar).
- Remove the duplicated route title from the top header bar (keep mobile menu button, language switcher, and account avatar link).
- Remove the `Admin` / `User` role badge from the Library toolbar strip.

### 6.4 Screen-by-Screen Redesign

- **Library Grid (`library-grid.tsx`):**
  - 2:3 poster shelf (`grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5`).
  - Displays TMDB `posterUrl` with subtle bottom gradient only along the lower edge for badge legibility, corner format tag (`2D 25G`), and TMDB rating badge when available; falls back to an editorial archival sleeve (warm paper border, Newsreader serif title, monospace catalog # and year) when no poster exists yet.
- **Library Table (`library-table.tsx`):**
  - Clean editorial catalog table: 36×54 poster thumbnail, monospace Catalog #, Title + Vietnamese subtitle, Format + Audio Spec badges, Year, quick `"Enrich"` button on unenriched rows, Edit/Delete actions.
- **Movie Detail (`movie-detail-screen.tsx`):**
  - Bright atmospheric header: soft light-washed TMDB backdrop (`opacity-20` blended into `--cv-canvas`/`--cv-surface`) paired with crisp 2:3 poster, `Newsreader` title, Vietnamese & original titles, genres, runtime, TMDB rating, director, top cast, and overview.
  - **"Match / Enrich TMDB" modal:** Search TMDB (pre-filled with title + year), inspect candidate posters/years/overviews side-by-side, toggle `"Overwrite non-empty fields"` (off by default), and apply.
  - **Owned Discs / Copies table:** Catalog #, Format, Audio Spec, Edition, Price, Purchase Batch link, and subtle `rawTitle` tooltip/expandable line for provenance.
- **Dashboard (`dashboard-screen.tsx`):**
  - **Preserves existing `admin` vs `user` (Viewer) role split (_existing codebase constraint_):**
    - **Admin view:** Compact 4-item archival summary strip (Movies, Discs, Total Spend, TMDB Enriched `%`), Recently Added Poster Shelf (newest 6 movies with real posters), and a 2-column bottom grid: Left = Dynamic Format Breakdown (`formatBreakdown` horizontal bars) + "Tonight's Pick" spotlight card; Right = Recent Purchase Batches + Quick Import / Export links.
    - **Viewer (`user`) view:** Keeps purchase/spend/import data hidden; shows 3-item summary strip (Movies, Watchlist, Collections) + "Pick for Tonight" action, Recently Added Poster Shelf, and Dynamic Format Breakdown.
- **Import Wizard (`import-screen.tsx`):**
  - **Step 1 (Upload & Purchase Info):** Batch details + `.xlsx` dropzone → calls `/imports/inspect` immediately on file selection to reveal **Sheet selector**, **Header row selector**, and **Saved Preset selector** before proceeding.
  - **Step 2 (Map & Extract Pipeline):**
    - Left/Top: Column mapping dropdowns + **Transform & Extract Rules** panel (toggleable Smart Disc Title Parser with per-field checkboxes, optional Delimiter Split, optional Custom Named-Group Regex, and Cleaners) + `"Save as Preset"` action.
    - Right/Bottom: **Live 5-Row Before → After Preview** updating as mapping/rules change so the owner immediately verifies `B7074.OTHER MOMMY 2026 ...` splits cleanly before parsing the full workbook.
  - **Step 3 (Editable Review & TMDB Enrich):**
    - Inline-editable table cells (`title`, `vietnameseTitle`, `releaseYear`, `catalogNumber`, `format`, `audioSpec`, `edition`, `price`) + row include/skip toggle + filter tabs (`All`, `Warnings / Unparsed`, `Duplicates`, `Unenriched`).
    - **"Enrich with TMDB"** toolbar button with live batch progress bar; ambiguous matches expose a compact candidate-picker popover right in the row.
  - **Step 4 (Done):** Summary of created movies, discs/copies, enriched count, and links to Library / Purchase Batch.

---

## 7. Decisions Made & What's Left to the Builder

### Calls Made in This Spec (for User Verification)

1. **`fileSizeMb` kept nullable in DB & Export, hidden in primary UI**: Preserves backward compatibility with existing records while removing all drive-capacity clutter from UI.
2. **`MovieCopy.quality` renamed to `format` + added `audioSpec` & `rawTitle`**: Preserves existing data via column rename and keeps `quality` as a deprecated read alias in `GET /movies` query parsing if needed.
3. **TMDB enrichment defaults to fill-missing-only (`overwrite: false`) + `tmdbId` dedup in Import**: Protects any Vietnamese titles, overviews, or release years the owner manually curated, and prevents duplicate movies when `tmdbId` already exists in the library.
4. **Library batch enrichment ("Enrich Unenriched") + `year`/`genre` filters**: Adds an Admin-only "Enrich Unenriched" action on Library (auto-applies exact matches, leaves ambiguous ones for manual dialog) and wires `year`/`genre` query filters alongside dynamic `format` chips so `/movies/facets` is fully utilized.
5. **Preserve existing `admin` vs `user` (Viewer) Dashboard split**: Viewer role continues to hide Total Spend, Purchase Batches, and Import CTA, showing Watchlist/Collections + Recently Added Poster Shelf instead.
6. **Bright `Archival Paper` default + `Be Vietnam Pro` / `Newsreader` fonts**: Keeps the interface bright and warm by default (with optional `Soft Dusk` in Settings for evening browsing).

### Left to the Builder (Implementation Planning Phase)

- Exact Prisma migration filenames and SQL ordering.
- Exact NestJS file/service decomposition inside `imports/parsers/` and `integrations/tmdb/`.
- Exact React component breakdown (e.g. `FormatCombobox`, `TmdbMatchDialog`, `ImportPipelinePanel`, `PosterCard`) and shadcn/ui primitive updates.
- Unit tests (Smart Disc Title Parser edge cases, Delimiter/Regex ReDoS guards, TMDB merger), integration tests, and frontend component tests.
- Exact English/Vietnamese i18n keys in `apps/web/messages/{en,vi}.json` and `apps/api/src/i18n/{en,vi}/common.json`.
