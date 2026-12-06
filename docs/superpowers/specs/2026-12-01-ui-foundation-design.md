# CineVault UI foundation

## Intent and decisions

Build a small, reusable UI foundation from the supplied
`docs/mockup/cinevault_personal_movie_library_mockup.tsx`. The owner wants to learn
Next.js incrementally. They selected **Next.js frontend + NestJS API**.

Replace the unused Vite application scaffold with Next.js App Router. Keep Vite only
as Vitest's test infrastructure. Keep NestJS and PostgreSQL/Prisma scaffolding intact.
No authentication, movie persistence or complete business screens in this step.

## Approaches

- Selected: Next.js frontend and existing NestJS API. Introduces App Router and
  server/client component boundaries without simultaneously redesigning the backend.
- Next.js full stack: fewer services, but replaces the agreed backend architecture;
  the owner did not choose this option.
- Stay on Vite: simplest scaffold, but does not meet the owner's learning goal.

## Visual contract

Keep warm cream surfaces, brown typography, compact controls, subtle borders/shadows,
rounded corners and baby-blue accents. Preserve the supplied mockup as a reference.
Use CSS custom properties for palette, semantic roles, typography, spacing, radii,
control sizes, shadows, motion and overlay layering. Map semantic roles into Tailwind.

The mockup's white-on-baby-blue button is 2.54:1 contrast. Use a darker accessible
primary action and retain baby blue for selected backgrounds, decoration and focus.
Use a darker muted text token for small text on cream. Explain these adjustments.

## First deliverable

- A server-rendered root layout and `/ui-kit` page; `/` links to the UI kit.
- ThemeProvider with typed warm/neutral surfaces, blue/sage/plum accents and two
  densities. Configuration is local UI state, resets on refresh, and requires no DB.
- Typed Button, IconButton, Badge, Card, Label, Input, Textarea, Select, Checkbox,
  Dialog, Drawer, DropdownMenu, simple Table, Pagination, EmptyState and brand logo.
- Compose existing Radix primitives for focus management, keyboard navigation,
  dismissal and portals. Portal content must inherit the selected theme.
- Inputs support native props/ref forwarding, label associations and described errors.
- Gallery demonstrates states, variants, theme/density controls and interactions.
- CSS overrides and component APIs documented with small learning examples.

## Explicitly later

Searchable combobox, rich calendar/date picker, virtualized DataTable, column
resizing/pinning/filtering, toasts, poster/movie-specific components and app navigation.
Start with native date inputs and a semantic table to keep the first learning step small.
No dark theme or saved theme preference in this step.

## Local database answer

SQLite is the lightest learning option (one file, no Docker). It is not a transparent
replacement for PostgreSQL: Prisma providers/migrations and PostgreSQL-specific
features differ. Do not introduce a second provider in this UI-only change. PostgreSQL
installed natively remains an option without Docker; Neon dev DB is another option.
Decide and document the database path when persistence becomes the next step.

## Verification

Frozen dependency install, formatting/lint, web typecheck and production build.
Behavior tests cover labeled error fields, disabled buttons, checkbox/select behavior,
dialog focus/dismissal, pagination bounds and theme changes. Browser smoke checks
cover hydration, overlay theme inheritance, responsiveness and keyboard interaction.
