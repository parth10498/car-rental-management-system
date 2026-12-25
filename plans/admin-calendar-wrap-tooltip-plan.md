# Plan: Wrap Calendar Event Text & Add Hover Tooltips

## Objective & Scope
Ensure long booking/block titles in the Admin Fleet Calendar (`AdminCalendarPage.tsx`) wrap cleanly inside their date cells without overflowing into adjacent dates, and expose full event details via a clear tooltip on hover across **Month**, **Week**, and **List** views.

## Impacted Files
- `frontend/src/pages/admin/AdminCalendarPage.tsx` — add a custom `eventContent` renderer (and `overflow-hidden`) that forces text wrapping (`whitespace-normal break-words leading-tight`), clips cleanly inside cell boundaries, and attaches a descriptive tooltip (`title` attribute with full booking title, status, and date range).
- `frontend/src/styles/index.css` — ensure FullCalendar event wrappers allow multi-line wrapping and never overflow neighboring cells (`overflow: hidden; white-space: normal;`).
- `frontend/src/test/adminCalendar.test.tsx` — add test asserting that a long calendar booking event renders wrapped inside its cell with a descriptive tooltip (`title`).

## Phased Checklist

### Phase 1: Plan
- [x] Create this phased plan (`plans/admin-calendar-wrap-tooltip-plan.md`).

### Phase 2: Implement Event Wrapping & Tooltips
- [x] Add custom `eventContent` renderer with `whitespace-normal break-words`, cell clipping, and full tooltip in `frontend/src/pages/admin/AdminCalendarPage.tsx`.
- [x] Add defensive wrapping/overflow rules for FullCalendar event containers in `frontend/src/styles/index.css`.

### Phase 3: Tests & Verification
- [x] Extend `frontend/src/test/adminCalendar.test.tsx` to verify long event wrapping and tooltip content.
- [x] Run `npm run typecheck`, `npm run lint`, `npx vitest run src/test/adminCalendar.test.tsx`, and `npm run build` in `frontend/`.
- [x] Mark all checklist items `[x]` and deliver the final report.
