# CineVault UI Foundation Implementation Plan

**Goal:** Deliver a reusable UI kit in Next.js while retaining NestJS and learning in small steps.

**Spec:** [UI foundation design](../specs/2026-12-01-ui-foundation-design.md).

**Architecture:** Next.js App Router pages compose a client-side component gallery.
Semantic CSS tokens and scoped theme configuration style native and Radix components.

**Tech stack:** Next.js 16, React 19, Tailwind 4, Radix, CVA, TypeScript, Vitest.

## Global constraints

- Preserve the source mockup and existing backend/database scaffold.
- No movie workflows, persistence or broad DataTable implementation.
- Theme changes must reach portaled controls; no browser APIs during server rendering.
- Use native props and typed variants; no `any` contracts.

## Tasks

- [x] Switch web scripts/config/dependencies to Next.js; adjust workspace checks and CI.
- [x] Add behavior tests, run them against missing foundation to establish failures.
- [x] Implement tokens, scoped theme provider, primitives and accessible overlays.
- [x] Add UI kit page, customization examples and an incremental learning guide.
- [x] Verify tests, lint, typecheck, build and browser behavior; record limitations.

## Review focus

- First render and hydration must agree without reading browser state during render.
- Dialog, drawer and select portals inherit the active theme and density.
- Error descriptions and icon buttons have accessible names.
- Pagination handles empty results and refuses navigation beyond bounds.
- Reference mockup stays untouched and is excluded from production lint/build inputs.

## Verification and review record

- Frozen install, workspace checks and production web build passed.
- Eight unit tests passed; two Chrome browser smoke tests passed at desktop/mobile viewports.
- Inspected gallery and themed dialog screenshots at desktop/mobile sizes.
- Independent static review found one important Select ref/validation forwarding gap;
  added a reproducing test (failed), implemented triggerProps, then passed all tests.
- Mixed checkbox now has a distinct minus indicator. Pagination expects finite numeric
  inputs; callers validate parsed/server values before passing them to the component.
- Browser testing reproduced mobile overflow from positioned hidden table labels;
  establishing the scroll wrapper as their containing block fixed viewport overflow
  and the displaced drawer close button. The smoke test checks viewport bounds.
- Screenshotting now follows an actual client interaction to avoid Playwright's caret
  styling racing hydration. Browser smoke checks report no console/hydration errors.
- No live database, API features, deployment or physical-device testing in this step.
