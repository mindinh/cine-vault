# Page scaffold and custom date picker

**Goal:** Match the mockup's custom picker, scaffold navigable Next.js pages, and
provide a concrete NestJS learning lesson without implementing business persistence.

**Reference:** `docs/REQUIREMENTS.md`, the supplied TSX mockup and the existing UI kit.

## Scope and design

- Reuse semantic tokens and Radix portals. Use React DayPicker for calendar keyboard
  behavior rather than copying the mockup's hand-written calendar logic.
- Date-only contract: controlled `YYYY-MM-DD` strings, no UTC timestamp conversion.
  Popover supports month navigation, Today/Yesterday/Clear, min/max and validation.
- Shared responsive workspace shell with active navigation and Next Link transitions.
- Routes: login, dashboard, library/movie detail, purchases/batch detail, import
  wizard scaffold/history, discover, watchlist, collections, settings; retain UI kit.
- Typed read-only fixtures for layout. No fake login/import/save/export success,
  API requests, browser data persistence or database changes.
- Pages stay Server Components where possible; forms/navigation/picker are small
  client components. Dynamic route params use Next.js 16's Promise contract.
- Write a Vietnamese NestJS lesson with bootstrap, module/controller/service/DTO,
  health endpoint, commands, verification and a small follow-up exercise. API code
  stays reserved for the owner to implement while learning.

## Work

- [x] Add calendar dependency and behavior tests; reproduce missing picker.
- [x] Implement shared date picker and replace the native date field in UI kit.
- [x] Add shell, typed fixtures and page routes with honest scaffold states.
- [x] Document routes and NestJS learning steps; update current-scope documentation.
- [x] Verify unit tests, lint, typecheck, build, desktop/mobile browser routes/picker.

## Review focus

- Date selection, clearing, month rollover, bounds and date-only handling.
- Calendar portal inherits theme, including inside dialogs; Escape restores focus.
- Invalid movie/batch IDs return 404; client navigation and active states are correct.
- No enabled action reports persistence/authentication that has not happened.
- Do not stop any pre-existing user preview server on port 3001; clean up only verification-owned processes.

## Verification recorded

- Frozen lockfile installation passed.
- Root check passed: formatting, ESLint, setup validation, web typecheck and 12 unit tests.
- Production web build passed with 24 generated pages.
- Four Chrome browser tests passed across desktop/mobile viewports, including keyboard
  day navigation and selection inside the Add movie dialog, Escape focus restoration,
  standalone calendar, route navigation and unknown-ID 404s.
- Library and calendar screenshots visually inspected.
- Nest lesson snippets compiled in temporary scratch; GET /api/v1/health returned
  the expected JSON and /health returned 404. Temporary sources/server removed.
- Read-only review found no critical or important issues. API has no source/tests yet;
  authentication, persistence, real file import and physical-device testing remain pending.
