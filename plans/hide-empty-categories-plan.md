# Plan: Hide Public Categories with Zero Vehicles

## Objective & Scope
Ensure categories that have **zero published, non-archived vehicles** are excluded from the public catalog API (`GET /api/v1/categories`) and public category filter UI (`HomePage` and `CarsPage` via `CategoryFilterBar`), while preserving all categories in the Admin Panel (`/admin/categories` and car forms) so administrators can continue managing and assigning vehicles to empty categories.

---

## Architecture & Impacted Files
1. **Backend Public Taxonomy Query**:
   - Filter `Category::query()->active()` with `->whereHas('cars', fn ($q) => $q->published())` in `TaxonomyController::categories()` so categories with zero published vehicles (including categories with only draft/archived cars) are not returned on the public API.
   - Keep `Admin\CategoryController` unchanged so admin management shows all categories.
2. **Frontend Defense-in-Depth Filter**:
   - Filter out categories with `cars_count <= 0` inside `CategoryFilterBar.tsx` before rendering desktop pills or mobile multi-select dropdown options.
3. **Tests**:
   - Add backend feature test coverage in `PublicCatalogAndEnquiryTest.php` verifying empty categories and draft/archived-only categories are omitted from `/api/v1/categories` while remaining visible in `/api/v1/admin/categories`.
   - Add frontend component test coverage in `categoryFilter.test.tsx` verifying categories with `cars_count: 0` are not rendered in either desktop pills or mobile dropdown options.

### Impacted Files
- `backend/app/Http/Controllers/Api/V1/Public/TaxonomyController.php`
- `frontend/src/components/CategoryFilterBar.tsx`
- `backend/tests/Feature/PublicCatalogAndEnquiryTest.php`
- `frontend/src/test/categoryFilter.test.tsx`

---

## Phased Checklist

### Phase 1: Plan & Scope
- [x] Inspect `TaxonomyController.php`, `Category.php`, `Car.php`, `CategoryFilterBar.tsx`, and public pages.
- [x] Create this phased implementation plan (`plans/hide-empty-categories-plan.md`).

### Phase 2: Backend & Frontend Filtering
- [x] Update `TaxonomyController::categories()` to require at least one published vehicle via `whereHas('cars', fn ($q) => $q->published())`.
- [x] Update `CategoryFilterBar.tsx` to ignore any category whose `cars_count` is `0` or less.

### Phase 3: Tests & Verification
- [x] Add feature test in `PublicCatalogAndEnquiryTest.php` covering 0-vehicle and draft/archived-only categories vs published categories + admin visibility.
- [x] Add unit test in `categoryFilter.test.tsx` ensuring `cars_count: 0` categories are omitted from desktop and mobile UI.
- [x] Run backend (`pint --test`, `php artisan test`) and frontend (`typecheck`, `lint`, `vitest`, `vite build`) verification, then update checklist to `[x]`.
