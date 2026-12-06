# CineVault — Lesson 02 (DTO & Validation) + Full-Stack i18n Design

> Date: 2026-12-06 | Status: Proposed | Scope: `packages/shared`, `apps/api`, `apps/web`

## 1. Intent & Why

Combine **NestJS Lesson 02 (DTOs, `ValidationPipe`, HTTP 400/404)** with **full-stack internationalization (`en` + `vi`)** across both NestJS and Next.js App Router:

- On the backend, `nestjs-i18n` integrates directly with `class-validator` (`I18nValidationPipe` + `I18nValidationExceptionFilter`), making DTO validation and localized API error handling a single, cohesive learning step.
- On the frontend, setting up `next-intl` now — while pages are still scaffolds — establishes the translation workflow early before real business screens multiply.
- Putting shared locale constants/types in `packages/shared` gives both apps a single source of truth.

## 2. Goals, Non-Goals & Anti-Goals

### Goals

- Support **`en`** (default) and **`vi`** across `apps/api` and `apps/web`.
- Share `SUPPORTED_LOCALES`, `DEFAULT_LOCALE`, `LOCALE_COOKIE_NAME`, `Locale`, and `isSupportedLocale()` from `@cine-vault/shared`.
- Teach NestJS DTO validation (`CreateMovieDto` for JSON body, query DTO for query params, `whitelist`, `forbidNonWhitelisted`, `transform`) with localized `400`/`404` responses via `nestjs-i18n`.
- Enable cookie-based `next-intl` in `apps/web` (working in both Server and Client Components) with a language switcher in Settings and `AppShell`, and wire `locale` into the existing `DatePicker`.
- Keep all existing workspace checks (`pnpm check`, `pnpm build:web`, `pnpm build:api`) green.

### Non-Goals

- No database, Prisma models, or authentication yet (those remain Lessons 03 & 04).
- No URL-prefixed locale routing (`/en/...`, `/vi/...`) — CineVault is a private, authenticated personal app that does not need SEO locale URLs.
- No translation of dynamic movie catalog titles (`preview-data.ts` stays as-is; only UI chrome/labels/messages are translated).

### Anti-Goals

- Do **not** create an in-memory array pretending to be a real movies database (per `docs/NESTJS_LEARNING.md`). The Lesson 02 DTO endpoint validates/normalizes input only and does not fake persistence.
- Do **not** restructure existing Next.js route folders or break `/library`, `/purchases`, `/settings`, `/ui-kit` URLs.

## 3. Approaches Considered

| Approach                                                           | Summary                                                                                                                                                                                        | Trade-offs                                                                                                        |
| ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| **1. Cookie-based `next-intl` + `nestjs-i18n` (Chosen)**           | `next-intl` reads locale from a cookie on the server; URLs stay `/library`, `/settings`. `nestjs-i18n` resolves locale from `?lang=` or `Accept-Language` and plugs into `I18nValidationPipe`. | No SEO URL prefix (unneeded for a private app); zero route churn; idiomatic for Next.js App Router + NestJS.      |
| 2. URL-prefixed `next-intl` (`/en/...`, `/vi/...`) + `nestjs-i18n` | Move all routes under `app/[locale]/...` with Next.js middleware and wrapped `<Link>`.                                                                                                         | Teaches `[locale]` routing/middleware, but requires moving all routes and rewriting existing tests.               |
| 3. Custom zero-dependency i18n                                     | Hand-rolled JSON dictionaries, React Context, and custom NestJS service.                                                                                                                       | No dependencies, but lacks `class-validator` integration, interpolation/plurals, and real-world library patterns. |

**Decision:** Approach 1 with default locale **`en`**, delivered in **2 phases** so backend Lesson 02 and frontend i18n each stay focused and verifiable.

## 4. Architecture & Phase Breakdown

### Phase 1: Shared Locales + Backend Lesson 02 (DTO & `nestjs-i18n`)

1. **Shared package (`packages/shared`)**
   - Export `SUPPORTED_LOCALES = ['en', 'vi'] as const`, `DEFAULT_LOCALE = 'en'`, `LOCALE_COOKIE_NAME = 'cinevault-locale'`, `type Locale`, and `isSupportedLocale(value: unknown): value is Locale`.
   - Build to `dist/` (CommonJS + `.d.ts`) so both `apps/api` (`NodeNext`) and `apps/web` (Next.js / Vitest) can import `@cine-vault/shared` cleanly.

2. **NestJS i18n (`apps/api`)**
   - Install `nestjs-i18n`.
   - Configure `I18nModule.forRoot(...)` in `AppModule`:
     - `fallbackLanguage: DEFAULT_LOCALE` (`'en'`)
     - `loaderOptions: { path: join(__dirname, 'i18n'), watch: process.env.NODE_ENV !== 'production' }`
     - `resolvers`: `[new QueryResolver(['lang']), AcceptLanguageResolver]`
   - Add JSON translation dictionaries in `apps/api/src/i18n/en/` and `apps/api/src/i18n/vi/`:
     - `common.json` (health/service messages, generic errors like `notFound`)
     - `validation.json` (localized `class-validator` messages: `isString`, `isNotEmpty`, `isInt`, `min`, `max`, `whitelistValidation`)
   - Update `apps/api/nest-cli.json` compiler options to copy `i18n/**/*` into `dist/` on build/watch.
   - Update `apps/api/src/app.ts`:
     - Replace `ValidationPipe` with `I18nValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })`.
     - Register `new I18nValidationExceptionFilter({ detailedErrors: false })` so validation failures return clean, localized `400` JSON responses.

3. **Lesson 02 DTO & Validation Practice (`apps/api/src/modules/movies/`)**
   - `CreateMovieDto` (`src/modules/movies/dto/create-movie.dto.ts`):
     - `title`: trimmed string, required non-empty (`@Transform` trim + `@IsString` + `@IsNotEmpty` using `i18nValidationMessage('validation.isNotEmpty')`).
     - `releaseYear?`: optional integer between `1800` and `9999` (`@IsOptional`, `@IsInt`, `@Min(1800)`, `@Max(9999)`).
   - `MovieLookupQueryDto` (`src/modules/movies/dto/movie-lookup-query.dto.ts`):
     - Demonstrates query-string DTO validation separately from JSON body DTOs (`@Type(() => Number)` for optional `year` query param).
   - `MoviesController` + `MoviesService` + `MoviesModule` (explicitly validation/learning endpoints until Prisma arrives in Lesson 03):
     - `POST /api/v1/movies/validate`: accepts `CreateMovieDto`, returns normalized payload + localized confirmation message.
     - `GET /api/v1/movies/preview/:slug`: accepts `MovieLookupQueryDto`, demonstrates localized `404 NotFoundException` when slug is unknown.
   - Integration tests (`apps/api/test/`):
     - Verify `GET /api/v1/health/version`.
     - Verify `POST /api/v1/movies/validate` returns `200/201` for valid payload, and localized `400` errors in both `en` (default) and `vi` (`Accept-Language: vi` and `?lang=vi`) for missing/whitespace title, invalid year, or unknown extra fields.
     - Verify localized `404` response in `en` and `vi`.

### Phase 2: Frontend `next-intl` + Language Switcher (`apps/web`)

1. **`next-intl` Setup**
   - Install `next-intl` in `apps/web`.
   - Wrap `apps/web/next.config.ts` with `createNextIntlPlugin('./src/i18n/request.ts')` and add `transpilePackages: ['@cine-vault/shared']` if needed.
   - Create `apps/web/src/i18n/request.ts`: reads `LOCALE_COOKIE_NAME` via `cookies()` from `next/headers`, validates with `isSupportedLocale`, falls back to `DEFAULT_LOCALE` (`'en'`), and loads `messages/${locale}.json`.
   - Create `apps/web/messages/en.json` and `apps/web/messages/vi.json` organized by namespace (`common`, `nav`, `settings`, `library`, `dashboard`, `purchases`, `imports`, `login`, `pages`).

2. **Root Layout & Language Switcher**
   - Update `apps/web/src/app/layout.tsx` to `async` Server Component: read `getLocale()` & `getMessages()`, set `<html lang={locale}>`, and wrap children in `<NextIntlClientProvider messages={messages}>`.
   - Add a Server Action `apps/web/src/i18n/actions.ts` (`setLocaleAction(locale: Locale)`) that validates the locale and sets the `cinevault-locale` cookie (`path: '/'`, `sameSite: 'lax'`, `maxAge: 1 year`).
   - Add a `LanguageSwitcher` client component (`apps/web/src/components/language-switcher.tsx`) that invokes `setLocaleAction` and calls `router.refresh()`. Place it in:
     - `SettingsPage` (alongside `ThemeControls`)
     - `AppShell` sidebar/header for quick switching from any page.

3. **Translate UI & Wire `DatePicker` Locale**
   - Migrate `AppShell` navigation labels, `SettingsPage`, `LibraryScreen`, `ImportScreen` (passing `locale` to `DatePicker`), `LoginPage`, and remaining scaffold page headers/descriptions to `useTranslations` / `getTranslations`.
   - Update Vitest test wrapper (`apps/web/src/test/`) to provide `NextIntlClientProvider` with `en` messages so existing component tests continue passing, and add unit tests for `LanguageSwitcher` / locale cookie switching.

## 5. Verification Plan

- `pnpm --filter @cine-vault/shared build` (or root `check` / `build` wiring)
- `pnpm check` (format, lint, setup, typecheck, unit tests, API integration tests)
- `pnpm build:api` and `pnpm build:web`
- Manual check via `Invoke-RestMethod` with `Accept-Language: vi` / `?lang=vi` on `apps/api`, and switching `EN` / `VI` in `apps/web` at `http://localhost:3001/library` and `/settings`.
