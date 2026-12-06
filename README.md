# CineVault

Personal movie library built incrementally with **Next.js App Router + NestJS**.
Current deliverable: reusable UI foundation and page scaffolds based on the supplied mockup.

## Start

Node **24.13.0**, pnpm **10.34.9**. Run from the workspace root:

```powershell
npx --yes pnpm@10.34.9 install --frozen-lockfile
npm run dev
```

Open **http://localhost:3001/library**. `/` redirects there. Components: **http://localhost:3001/ui-kit**. Use `pnpm` directly if
installed. The UI preview needs no API, database or environment files.

pnpm is also pinned as a local devDependency, so `npm run dev` works without a
global pnpm installation after the initial install. Keep this terminal running;
press Ctrl+C to stop the server before starting another instance on port 3001.

Read [UI foundation — learning step 01](docs/UI_FOUNDATION.md) for the file-by-file
learning guide, component APIs, theme overrides and local SQLite/PostgreSQL choices.
See [page scaffolds](docs/PAGES.md) and [NestJS lesson 01](docs/NESTJS_LEARNING.md).

## Workspace

```text
apps/web/          Next.js 16, React 19, Tailwind 4, Radix, Vitest, Playwright
  src/app/         App Router pages/layout
  src/theme/       semantic CSS tokens and typed presets
  src/components/  UI primitives, logo, scoped ThemeProvider
  src/features/    UI kit and interactive page previews
apps/api/          NestJS 11 health API; Prisma 7 scaffold, no persistence yet
packages/shared/   reserved API transport contracts, no runtime exports yet
docs/              requirements, design, reference mockup and learning guide
```

The approved [UI design](docs/superpowers/specs/2026-12-01-ui-foundation-design.md)
supersedes Vite for the frontend. Vite remains only for Vitest. The original
[design](docs/DESIGN.md) and [requirements](docs/REQUIREMENTS.md) describe the larger
product. Next.js hosting is undecided; revalidate the original Cloudflare Pages
proposal before deployment.

## Scripts

| Command                                      | Status                                                                 |
| -------------------------------------------- | ---------------------------------------------------------------------- |
| `npm run dev`                                | Start Next.js (3001) and NestJS (3000); Ctrl+C stops both              |
| `npm run dev:web` / `npm run dev:api`        | Start only the frontend or API                                         |
| `pnpm check`                                 | Formatting, lint, setup, web/API typecheck, unit and health HTTP tests |
| `pnpm build` / `pnpm build:web`              | Build the web app for production                                       |
| `pnpm --filter @cine-vault/web start`        | Serve the built web app                                                |
| `pnpm --filter @cine-vault/web test:browser` | Chrome desktop/mobile viewport smoke tests; Google Chrome required     |
| `pnpm build:api` / `pnpm typecheck:api`      | Build or typecheck NestJS                                              |
| `pnpm db:validate`                           | Validate Prisma scaffold using API environment                         |
| `pnpm db:generate` / `pnpm db:studio`        | Prepared; require domain models/database                               |
| `pnpm db:migrate`                            | Development only; requires a database and domain schema                |
| `pnpm db:deploy`                             | Apply reviewed migrations to the intended database                     |

CI checks workspace configuration, web unit tests, health HTTP tests, web/API builds and Prisma schema.
Health is available at **http://localhost:3000/api/v1/health** without DB or API keys.
It confirms HTTP liveness only. Database integration and business features
come later. Browser tests run locally; screenshots/reports are git-ignored.

## Environment and database

Before API/database work, copy templates once, preserving existing local files:

```powershell
Copy-Item .env.example .env
Copy-Item apps/api/.env.example apps/api/.env
Copy-Item apps/web/.env.example apps/web/.env
```

Root env supplies Compose, API env supplies Nest/Prisma, web env supplies Next.js.
`NEXT_PUBLIC_*` variables are public: never put secrets there. Example DB credentials
are local-only; generate a random JWT secret before implementing auth.

PostgreSQL remains the planned datastore. With Docker, use `pnpm db:up`, `pnpm db:logs`
and `pnpm db:down` (retains the named volume). Docker is unavailable on this machine;
database startup has not been verified. SQLite is a lightweight learning option,
but requires a separate Prisma provider/schema/migrations. This step does not change DB.

Prisma v7 CLI uses `apps/api/prisma.config.ts`, preferring DIRECT_DATABASE_URL when
set, otherwise DATABASE_URL. The future runtime uses `@prisma/adapter-pg` with
DATABASE_URL. No domain schema/client/migration exists yet.

Pages use sample data; authentication, movie persistence, completed business flows, advanced DataTable,
deployment and backup/restore are not implemented. Git has not been initialized automatically.
