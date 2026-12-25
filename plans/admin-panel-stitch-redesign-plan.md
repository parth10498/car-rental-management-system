# Plan: Admin Panel Redesign with Google Stitch & Multi-Select Controls

## Objective & Scope
1. Design the **RoyalDrive Rentals Admin Console** in Google Stitch (`projects/16861522537433816581`), anchored to the existing **Editorial Luxury** `DESIGN.md` (warm sand `#FBF9F5`, terracotta-sienna `#6E2517`, brushed bronze `#7C5730`, forest-teal `#004541`, dark sidebar `#131412`, `Playfair Display`, `Instrument Sans`, `Source Code Pro` tabular numbers).
2. Apply the Stitch design system across the Admin Console shell and key management pages (`AdminLayout`, `AdminDashboardPage`, `AdminBookingsPage`, `AdminCarsPage`, `AdminCarFormPage`, `AdminSettingsPage`).
3. Introduce a reusable **`MultiSelectDropdown`** component and add multi-select filters & bulk row selection where appropriate across admin sections (`AdminCarsPage`, `AdminBookingsPage`, and select-all / clear-all controls on `AdminCarFormPage`).

## Impacted Files
### Google Stitch (Design Reference)
- `projects/16861522537433816581` — generate Admin Operations Dashboard (1440px) and Admin Fleet & Bookings Multi-Select screens (1440px), anchored to existing `DESIGN.md`, and preview inline with `project_preview`.

### Frontend (`frontend/src/`)
- `components/MultiSelectDropdown.tsx` *(new)* — reusable multi-select dropdown with checkboxes, selected count badge, chips, Select All, and Clear All controls.
- `layouts/AdminLayout.tsx` — Stitch Editorial Luxury dark sidebar (`#131412`), terracotta active pill (`#6E2517`), crisp warm-sand workspace (`#FBF9F5`), hairline header border (`#DBC1BC`), serif console title.
- `pages/admin/AdminDashboardPage.tsx` — KPI cards with `Source Code Pro` tabular numbers, warm hairline borders, terracotta/bronze icons, and crisp pending/upcoming queue lists.
- `pages/admin/AdminCarsPage.tsx` — Stitch table styling + multi-select **Categories** & **Statuses** filter dropdowns + row multi-select checkboxes with bulk action bar (`Publish Selected`, `Draft Selected`, `Feature Selected`, `Clear`).
- `pages/admin/AdminBookingsPage.tsx` — Stitch table styling + multi-select **Statuses** & **Vehicles** filter dropdowns + row multi-select checkboxes with bulk selection summary (`Clear`, quick count badge, single-click CSV export).
- `pages/admin/AdminCarFormPage.tsx` — Stitch editorial form cards + `Select all` / `Clear all` controls for Occasions, Time Slots, and Amenities.
- `pages/admin/AdminSettingsPage.tsx` — align card borders, labels, GST highlight card, and primary button to Stitch `rd-*` tokens (keeping webhook section hidden).
- `test/multiSelectDropdown.test.tsx` *(new)* — verify `MultiSelectDropdown` multi-select toggle, Select All, Clear All, and chip removal.

## Phased Checklist

### Phase 1: Plan & Stitch Design Generation
- [x] Inspect existing `AdminLayout`, `AdminDashboardPage`, `AdminCarsPage`, `AdminBookingsPage`, and `AdminCarFormPage`.
- [x] Create this phased plan (`plans/admin-panel-stitch-redesign-plan.md`).
- [x] Generate Admin Console screens in Stitch (`projects/16861522537433816581`) anchored to `DESIGN.md` and preview inline.

### Phase 2: Reusable Multi-Select & Admin Layout Shell
- [x] Create `frontend/src/components/MultiSelectDropdown.tsx`.
- [x] Update `frontend/src/layouts/AdminLayout.tsx` with Stitch Editorial Luxury tokens.

### Phase 3: Admin Pages Redesign & Multi-Select Integration
- [x] Update `frontend/src/pages/admin/AdminDashboardPage.tsx`.
- [x] Update `frontend/src/pages/admin/AdminCarsPage.tsx` (multi-select category/status filters + bulk row actions).
- [x] Update `frontend/src/pages/admin/AdminBookingsPage.tsx` (multi-select status/vehicle filters + row selection bar).
- [x] Update `frontend/src/pages/admin/AdminCarFormPage.tsx` (editorial styling + select-all / clear-all controls on Occasions, Time Slots, Amenities).
- [x] Update `frontend/src/pages/admin/AdminSettingsPage.tsx` (Stitch tokens, keeping webhook section hidden).

### Phase 4: Tests & Verification
- [x] Add `frontend/src/test/multiSelectDropdown.test.tsx`.
- [x] Run `npm run typecheck`, `npm run lint`, `npm test -- --run`, and `npm run build` in `frontend/`.
- [x] Mark all checklist items `[x]` and summarize the update.
