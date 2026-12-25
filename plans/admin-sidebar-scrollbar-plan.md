# Plan: Sleek Custom Scrollbar UI for Admin Sidebar

## Objective & Scope
Replace the bright default OS/browser scrollbar inside the dark `#131412` Admin Console sidebar with a slim, subtle dark-theme scrollbar matching the Stitch **Editorial Luxury** palette across Chromium/Edge/Safari and Firefox.

## Impacted Files
- `frontend/src/styles/index.css` — add `.rd-sidebar-scroll` utility class (`6px` thin pill thumb, transparent track, warm dark gray `#3a3a36` thumb, brushed bronze `#a67c52` hover, plus Firefox `scrollbar-width` / `scrollbar-color`).
- `frontend/src/layouts/AdminLayout.tsx` — apply `rd-sidebar-scroll` to the sidebar `<nav>` container.

## Phased Checklist

### Phase 1: Plan
- [x] Create this phased plan (`plans/admin-sidebar-scrollbar-plan.md`).

### Phase 2: Implement Custom Sidebar Scrollbar
- [x] Add `.rd-sidebar-scroll` rules to `frontend/src/styles/index.css`.
- [x] Apply `rd-sidebar-scroll` to the sidebar `<nav>` in `frontend/src/layouts/AdminLayout.tsx`.

### Phase 3: Verification
- [x] Run `npm run typecheck`, `npm run lint`, and `npm run build` in `frontend/`.
- [x] Mark all checklist items `[x]` and summarize the update.
