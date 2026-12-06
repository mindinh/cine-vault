# Personal Movie Library — Requirements

> Version: 1.0 | Status: Proposed | Scope: Personal use

## 1. Overview

A personal movie collection manager that consolidates movie lists received as Excel files after each purchase. The application enables fast lookup, prevents unintended duplicate purchases, tracks purchase history and helps the owner organize and discover movies already owned.

### Goals
- Maintain one reliable catalog of owned movies and their versions.
- Import purchase lists with minimal manual data entry.
- Search, filter and sort efficiently on desktop and mobile.
- Preserve original catalog numbers and purchase provenance.
- Operate within free hosting quotas where practical.

### Assumptions and boundaries
- One owner account initially; no public registration or sharing.
- The application manages metadata, not video uploads, downloads or streaming.
- Excel files may have different columns and formats; actual samples are not yet available.
- A movie may have multiple owned copies (quality, edition, storage location).
- Catalog numbers are text to preserve leading zeros; their uniqueness across sellers is not assumed.
- UI can use English labels initially; Vietnamese and English movie titles are supported.

## 2. Roles

| Role | Responsibilities |
|---|---|
| Owner | Manage movies, purchases, imports, watch status, settings and backups |

All application data and write operations require authentication.

## 3. Functional requirements

Priority: **P0** = MVP required; **P1** = enhancement after core MVP; **P2** = future option.

| ID | Feature | Requirement | Priority |
|---|---|---|---|
| FR-01 | Authentication | Owner can log in, log out and access private data only. | P0 |
| FR-02 | Movie library | View owned movies in a paginated table, including titles, year, catalog number, quality and purchase date. | P0 |
| FR-03 | Search | Search Vietnamese/original/English titles and catalog numbers, case-insensitively and without requiring Vietnamese accents. | P0 |
| FR-04 | Filter and sort | Filter by year, quality, purchase batch, seller and storage location; sort by title, year, catalog number and purchase date. | P0 |
| FR-05 | Movie details | View movie metadata, all owned copies and linked purchases. | P0 |
| FR-06 | Manual management | Create, edit and remove movie copies; update shared movie metadata without affecting unrelated copies. | P0 |
| FR-07 | Excel import | Upload .xlsx, select a worksheet and map source columns to supported fields. | P0 |
| FR-08 | Validation | Normalize and validate rows; display actionable row/field errors before committing. | P0 |
| FR-09 | Duplicate detection | Detect repeated rows and potential matches against owned movies/copies; distinguish new movies from new versions. | P0 |
| FR-10 | Import preview | Show valid, invalid, duplicate and unresolved rows; permit edits, skip or explicit resolution. | P0 |
| FR-11 | Confirm import | Atomically persist accepted rows, purchase batch and import audit record. | P0 |
| FR-12 | Purchase history | View each purchase batch, seller, date, total cost, notes and associated copies. | P0 |
| FR-13 | Import history | View source filename, status, row counts and import timestamp. | P0 |
| FR-14 | Export | Export all owned copies or filtered results as .xlsx, including purchase references. | P0 |
| FR-15 | Storage management | Record optional drive/NAS label, folder path and file size per copy; no filesystem scan in MVP. | P0 |
| FR-16 | Import templates | Save and reuse worksheet/column mappings by seller. | P1 |
| FR-17 | Import rollback | Undo an entire confirmed import when no dependent edits make removal unsafe. | P1 |
| FR-18 | Metadata enrichment | Search TMDB, review candidate matches and retrieve poster, overview, runtime, genres and titles. | P1 |
| FR-19 | Watch status | Mark movies as unwatched, watching or watched; record last watched date. | P1 |
| FR-20 | Favorites and rating | Mark favorites and assign personal ratings. | P1 |
| FR-21 | Watchlist | Track movies to buy or watch, including movies not yet owned. | P1 |
| FR-22 | Collections | Create custom collections and order movies within them. | P1 |
| FR-23 | Dashboard | Show counts of distinct movies and copies, recent purchases, costs, storage and watch progress. | P1 |
| FR-24 | Grid view | Browse poster cards with search and filters. | P1 |
| FR-25 | Random movie | Choose a random owned movie from the current filter set. | P1 |
| FR-26 | PWA | Install the responsive web app on supported devices; offline writes are out of scope. | P2 |
| FR-27 | TV series | Manage series, seasons and episodes. | P2 |
| FR-28 | Media integration | Optional Plex/Jellyfin or local drive inventory integration. | P2 |

## 4. Excel import workflow

1. Enter purchase information: date, seller, optional total amount, currency and notes.
2. Upload workbook and select worksheet/header row.
3. Map columns and preview parsed values.
4. Backend normalizes values, validates rows and identifies duplicates.
5. Owner resolves issues and chooses which rows to import.
6. Confirm import; backend revalidates against current data and commits in one transaction.
7. Show the resulting purchase batch and import summary.

### Field mapping

| Target field | Required | Notes |
|---|---|---|
| Title | Yes | At least one non-empty title |
| Original title / Vietnamese title | No | Alternative names |
| Release year | No | Unknown allowed |
| Catalog number | No | Preserve source value, including leading zeros when present in source/formatted cell |
| Quality | No | e.g. 720p, 1080p, 2160p/4K, other |
| Edition | No | e.g. theatrical, extended, remastered |
| File size | No | Explicit source unit; normalize to bytes |
| Storage location / path | No | Logical label and optional relative path |
| Item price | No | Non-negative amount; currency inherited from batch |
| Notes | No | Free text |

### Duplicate handling rules

- Exact TMDB ID (when available) is a strong movie identity match, not proof of duplicate ownership.
- Normalized title plus year identifies a possible movie match; unknown years or alternative names require caution.
- Same movie with different quality/edition/location may be a legitimate new copy.
- Repeated rows in the workbook and identical existing copies are flagged; owner chooses skip, link existing movie and add copy, or create separate movie where justified.
- Never silently merge ambiguous matches or overwrite existing metadata.
- Reconfirming the same import session must not create duplicate batches or copies.

### Acceptance criteria

| ID | Scenario | Expected result |
|---|---|---|
| AC-01 | Upload valid workbook with 20 new rows | Preview shows 20 valid rows; confirmation creates one batch and 20 copies. |
| AC-02 | Missing title on a row | Row is invalid and cannot be imported until fixed or skipped. |
| AC-03 | Existing 1080p movie imported as 4K | Existing movie is suggested; owner can create a separate 4K copy. |
| AC-04 | Same copy appears twice | Duplicate warning is shown; no automatic second copy is created. |
| AC-05 | Confirmation fails midway | No partial movies, copies or purchase batch remain committed. |
| AC-06 | Confirm request retried | Same committed result is returned; no second batch. |
| AC-07 | Search `mat biec` | Matches a stored title `Mắt biếc`. |
| AC-08 | Catalog number `0012` imported | Display/export retains `0012` if the source preserves it. |
| AC-09 | Filter by purchase batch and quality | Only matching copies are returned, with consistent pagination. |
| AC-10 | Unauthenticated request | API returns 401; no personal data is exposed. |
| AC-11 | Export filtered library | Workbook contains the matching records across all pages. |
| AC-12 | Delete last copy of a movie | Movie can remain for watchlist/history; no longer appears in owned-only library. |
| AC-13 | TMDB unavailable (P1) | Core import/search still works; enrichment can be retried later. |

## 5. Screens and navigation

| Screen | Main interactions |
|---|---|
| Login | Owner sign-in |
| Library (default) | Search, filters, table, add/edit copy, export; grid view P1 |
| Movie detail | Metadata, versions, purchase links, storage info; watch status P1 |
| Purchases | Batch list and detail, start new import |
| Import wizard | Upload → mapping → preview/resolution → confirmation → result |
| Import history | Audit results and rollback where eligible (P1) |
| Settings | Owner account, storage labels, backup/export, saved mappings (P1) |
| Dashboard (P1) | Collection and purchase statistics |
| Watchlist / Collections (P1) | Personal lists and organization |

## 6. Non-functional requirements

| ID | Requirement |
|---|---|
| NFR-01 | Responsive web UI usable on mobile and desktop. |
| NFR-02 | Backend is the authority for validation, authorization and persistence; no direct frontend DB access. |
| NFR-03 | Target p95 search response under 500 ms for 10,000 owned copies in a warm environment; measure before claiming compliance. Cold starts excluded. |
| NFR-04 | Initial import limit: 10 MB and 5,000 rows per workbook; configurable after testing. |
| NFR-05 | Use HTTPS in production, secure password storage, restricted CORS and rate-limited login. |
| NFR-06 | Protect database credentials and TMDB secrets; never expose them in frontend bundles or logs. |
| NFR-07 | Maintain database migrations, automated tests, structured error handling and API documentation. |
| NFR-08 | Provide manual database backup/restore procedure; Excel export alone is not a complete backup. |
| NFR-09 | Target zero recurring hosting cost within provider quotas; tolerate cold starts and temporary unavailability. |
| NFR-10 | No permanent storage of uploaded source workbook by default; temporary import data expires. |

## 7. Delivery plan

| Phase | Deliverables | Exit criteria |
|---|---|---|
| 1 — Foundation | Monorepo, auth, DB schema, library CRUD, search/filter | Private catalog works end-to-end |
| 2 — Import & purchase | Excel wizard, duplicate detection, transactional commit, history/export | All P0 acceptance criteria pass |
| 3 — Movie experience | TMDB, watch status, poster grid, collections, dashboard | P1 features tested independently |
| 4 — Release | Deployment, responsive QA, backup/restore, CI | Owner can operate and recover the app |

## 8. Open decisions

- Review real Excel examples to confirm headers, merged cells, multiple sheets, file-size units and catalog-number semantics.
- Determine whether purchase amount is per movie, per batch, or both; default currency VND is proposed, not mandatory.
- Confirm whether source files are usually .xlsx; legacy .xls/CSV support is deferred.
- Confirm whether deleting purchase history should ever be allowed; MVP favors preserving audit records.
- Verify hosting quotas and deployment configuration at release time.
