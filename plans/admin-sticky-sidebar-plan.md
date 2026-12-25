# Plan: Sticky Admin Sidebar with Independent Scroll

## Objective & Scope
Make the desktop Admin Console sidebar stay pinned (`sticky top-0 h-screen`) while the main content area scrolls independently, and allow the sidebar's navigation list to scroll inside itself when taller than the viewport height while keeping the brand header and signed-in user footer visible.

## Impacted Files
- `frontend/src/layouts/AdminLayout.tsx` — add `lg:sticky lg:top-0 lg:h-screen` to the desktop `<aside>` and `overflow-hidden` to the sidebar flex container so `<nav>` scrolls independently.

## Phased Checklist

### Phase 1: Plan
- [x] Create this phased plan (`plans/admin-sticky-sidebar-plan.md`).

### Phase 2: Implement Sticky Sidebar
- [x] Update desktop `<aside>` and sidebar container in `frontend/src/layouts/AdminLayout.tsx`.

### Phase 3: Verification
- [x] Run `npm run typecheck`, `npm run lint`, and `npm run build` in `frontend/`.
- [x] Mark all checklist items `[x]` and summarize the change.
