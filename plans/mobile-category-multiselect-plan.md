# Plan: Responsive Mobile Multi-Select Category Dropdown & Multi-Category Filtering

**Created Date**: 2026-12-24  
**Status**: Completed  
**Plan File**: `plans/mobile-category-multiselect-plan.md`

---

## 1. Overview & Objective
Improve mobile responsiveness (`< 768px`) for vehicle category filtering by rendering a compact multi-select dropdown with checkboxes on mobile viewports while retaining clickable category pills on desktop (`>= 768px`), backed by multi-category API filtering (`?category=slug1,slug2`).

## 2. Technical Architecture & Impacted Files
- **Backend**:
  - `backend/app/Http/Requests/Public/CarIndexRequest.php` — allow comma-separated category slugs up to 500 chars.
  - `backend/app/Http/Controllers/Api/V1/Public/CarController.php` — split comma-separated `category` slugs and filter via `whereIn('slug', $slugs)`.
  - `backend/tests/Feature/PublicCatalogAndEnquiryTest.php` — verify multi-category filtering (`?category=slug1,slug2`).
- **Frontend**:
  - `frontend/src/components/CategoryFilterBar.tsx` — responsive UI: mobile (`md:hidden`) accessible multi-select dropdown with checkboxes + clear/done actions + removable selected chips; desktop (`hidden md:flex`) clickable multi-toggle pills.
  - `frontend/src/pages/public/HomePage.tsx` — manage `selectedCategories: string[]` and pass comma-joined slugs to `fetchPublicCars` & "View all vehicles" link.
  - `frontend/src/pages/public/CarsPage.tsx` — parse comma-separated `category` URL param into `string[]`, wire `CategoryFilterBar` multi-select, and remove the duplicate single-select category dropdown.
  - `frontend/src/test/categoryFilter.test.tsx` — Vitest coverage for multi-select dropdown toggle & clear actions and desktop pills.

## 3. Phased Checklist
### Phase 1: Backend Multi-Category Filtering
- [x] Update `CarIndexRequest.php` and `Public\CarController.php` to support comma-separated category slugs.
- [x] Add PHPUnit test verifying `?category=slug1,slug2` returns cars from both categories.

### Phase 2: Responsive Frontend Multi-Select Dropdown & Pills
- [x] Update `CategoryFilterBar.tsx` with mobile multi-select checkbox dropdown (`md:hidden`) and desktop pills (`hidden md:flex`).
- [x] Update `HomePage.tsx` and `CarsPage.tsx` for multi-category state and URL synchronization.
- [x] Update `categoryFilter.test.tsx` for multi-select behavior.

### Phase 3: Verification
- [x] Run backend `php artisan test` (18 passed, 115 assertions) and `pint --test` (passed).
- [x] Run frontend `typecheck`, `lint`, `test` (6 passed across 3 files), and `build` (passed).
- [x] Verify live on `http://localhost:5173/` at both `360x800` (mobile multi-select dropdown) and `1280x800` (desktop pills) via Playwright.
