# Plan: Clickable Vehicle Category Filter Pills on Public Website

**Created Date**: 2026-12-24  
**Status**: Completed  
**Plan File**: `plans/public-category-filter-pills-plan.md`

---

## 1. Overview & Objective
Add clickable vehicle category filter pills displaying all active category names on the public website (`/` HomePage and `/cars` CarsPage) so visitors can filter vehicles with a single click.

## 2. Technical Architecture & Impacted Files
- **API**: Reused existing `GET /api/v1/categories` (`fetchPublicCategories`) and `GET /api/v1/cars?category=<slug>` (`fetchPublicCars`).
- **Files Created/Modified**:
  - `frontend/src/components/CategoryFilterBar.tsx` — accessible pill bar displaying `"All"` + every active category name and published vehicle count.
  - `frontend/src/pages/public/CarsPage.tsx` — added clickable category pill bar synced with the `category` URL parameter and Category dropdown.
  - `frontend/src/pages/public/HomePage.tsx` — added clickable category pill bar above the fleet grid on the homepage so clicking any category filters displayed vehicles live (and carries the selection into "View all vehicles").
  - `frontend/src/test/categoryFilter.test.tsx` — added Vitest component test verifying category pills render and toggle filter selection on click.

## 3. Phased Checklist
### Phase 1: Public Fleet & Home Category Filter UI
- [x] Add accessible clickable category pills (`All`, plus every active category name and vehicle count) to `CarsPage.tsx`.
- [x] Add clickable category pills to `HomePage.tsx` fleet showcase so clicking filters vehicles live on the homepage.

### Phase 2: Verification & Build
- [x] Add Vitest component test for clickable category pills (`categoryFilter.test.tsx`).
- [x] Run `npm run typecheck`, `npm run lint`, `npm test` (5 passed across 3 files), and `npm run build` in `frontend/`.
- [x] Verify live on `http://localhost:5173/` and `http://localhost:5173/cars` via Playwright.
