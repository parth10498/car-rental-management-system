# Plan: Proper Open-Source Calendar UI (FullCalendar v7 Breezy Theme)

## Objective & Scope
Fix the unstyled/improper Admin Fleet Calendar UI by properly configuring the already-installed open-source **FullCalendar v7** library (`@fullcalendar/react`) with its **Breezy** theme plugin, stylesheet, and **Amber** palette (previously `classic/theme.css` was imported without its palette CSS or theme plugin), adding the **List / Agenda** view (`@fullcalendar/react/list`), and harmonizing its CSS custom properties with our Stitch **Editorial Luxury** palette (`#6E2517` terracotta, `#DBC1BC` hairline borders, `#1B1C1A` ink). Also upgrade the calendar's vehicle filter to our reusable `MultiSelectDropdown`.

## Impacted Files
- `frontend/src/styles/index.css` — add Stitch Editorial Luxury variable overrides for FullCalendar v7 Breezy theme (`--fc-breezy-*`).
- `frontend/src/pages/admin/AdminCalendarPage.tsx` — switch to `breezyThemePlugin`, import `@fullcalendar/react/themes/breezy/theme.css` + `@fullcalendar/react/themes/breezy/palettes/amber.css`, add `listPlugin` (`Month`, `Week`, `Agenda` views), set `dayMaxEvents={3}` + `nowIndicator` + crisp status colors, use `MultiSelectDropdown` for vehicles, and style the surrounding card/header with Stitch `rd-*` tokens.
- `frontend/src/test/adminCalendar.test.tsx` *(new)* — verify `AdminCalendarPage` renders the FullCalendar toolbar, Month/Week/Agenda view buttons, status legend, and events.

## Phased Checklist

### Phase 1: Plan & Diagnosis
- [x] Inspect `AdminCalendarPage.tsx` and `@fullcalendar/react` exports/themes (`breezy`, `palettes/amber.css`, `list`).
- [x] Create this phased plan (`plans/admin-calendar-ui-plan.md`).

### Phase 2: Configure FullCalendar v7 Breezy Theme & Agenda View
- [x] Override `--fc-breezy-*` tokens in `frontend/src/styles/index.css` to match Stitch Editorial Luxury.
- [x] Update `frontend/src/pages/admin/AdminCalendarPage.tsx` with `breezyThemePlugin`, `listPlugin`, proper CSS imports, multi-select vehicle filter, and refined legend/header styling.

### Phase 3: Tests & Verification
- [x] Add `frontend/src/test/adminCalendar.test.tsx`.
- [x] Run `npm run typecheck`, `npm run lint`, `npx vitest run src/test/adminCalendar.test.tsx`, and `npm run build` in `frontend/`.
- [x] Mark all checklist items `[x]` and deliver the final report.
