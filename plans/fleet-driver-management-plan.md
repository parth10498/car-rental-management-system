# Plan: Fleet Driver Management & Mandatory Driver Assignment

**Created Date**: 2026-12-24  
**Status**: Completed  
**Plan File**: `plans/fleet-driver-management-plan.md`

---

## 1. Overview & Objective
Add full Driver management to the Admin Panel and allow administrators to mark vehicles as **"With Driver (Mandatory)"** (enabled by default on new fleet creation) and select an assigned driver from the Admin Driver directory. On the public website, vehicles configured with a mandatory driver clearly show that the vehicle comes with a driver, that a driver is mandatory per admin policy, and display the assigned driver's public profile details.

## 2. Technical Architecture & Impacted Files
- **Database & Models**:
  - `backend/database/migrations/2026_12_24_100001_create_drivers_and_add_driver_columns_to_cars.php` — create `drivers` table (`id`, `name`, `phone`, `license_number`, `experience_years`, `languages`, `notes`, `is_active`, `timestamps`) and add `driver_required` (boolean, default `true`) + `driver_id` (nullable FK -> `drivers.id` `nullOnDelete`/`restrictOnDelete`) to `cars`.
  - `backend/app/Models/Driver.php` — model, casts, `cars()` relationship, `scopeActive`.
  - `backend/app/Models/Car.php` — add `driver_required`, `driver_id`, `driver()` relationship.
  - `backend/database/factories/DriverFactory.php` & `backend/database/seeders/FleetAndBookingSeeder.php` — seed realistic drivers and link seeded fleet vehicles.
- **Backend API & Validation**:
  - Dedicated FormRequests: `DriverIndexRequest`, `DriverStoreRequest`, `DriverUpdateRequest`, `DriverDeleteRequest` in `backend/app/Http/Requests/Admin/`.
  - Update `AdminCarStoreRequest.php`, `AdminCarUpdateRequest.php`, `FleetService.php` for `driver_required` & `driver_id` (`required_if:driver_required,true`).
  - `backend/app/Http/Resources/DriverResource.php` (safe public vs admin serialization) & update `CarResource.php`.
  - `backend/app/Http/Controllers/Api/V1/Admin/DriverController.php` (`index`, `store`, `update`, `destroy` with 409 in-use guard).
  - Update `Public\CarController.php` (`index`, `show`) to eager-load `driver` and `routes/api.php` for `/admin/drivers`.
- **Frontend**:
  - `frontend/src/types/api.ts`, `frontend/src/api/endpoints.ts`, `frontend/src/api/queryKeys.ts`, `frontend/src/schemas/forms.ts` — typed `Driver` & `driver_required`/`driver_id` fields.
  - `frontend/src/pages/admin/AdminDriversPage.tsx` — Admin CRUD page (`/admin/drivers`) + sidebar link in `AdminLayout.tsx` + route in `App.tsx`.
  - `frontend/src/pages/admin/AdminCarFormPage.tsx` — default `driver_required: true` checkbox, driver selector dropdown from `/admin/drivers`, plus quick link/inline modal to add a driver if needed.
  - `frontend/src/components/CarCard.tsx`, `frontend/src/pages/public/CarDetailPage.tsx`, `frontend/src/pages/public/BookCarPage.tsx` — display "With Driver · Mandatory" badge and driver profile card (name, experience, languages).

## 3. Phased Checklist
### Phase 1: Backend Schema, Models, Seeders & FormRequests
- [x] Create `drivers` migration + `cars.driver_required` & `cars.driver_id` columns and run migrations on MySQL.
- [x] Create `Driver` model, `DriverFactory`, update `Car` model, and update `FleetAndBookingSeeder`.
- [x] Create `DriverResource`, `DriverIndexRequest`, `DriverStoreRequest`, `DriverUpdateRequest`, `DriverDeleteRequest`, and `Admin\DriverController`.
- [x] Update `AdminCarStoreRequest`, `AdminCarUpdateRequest`, `FleetService`, `CarResource`, `Public\CarController`, `Admin\CarController`, and `routes/api.php`.

### Phase 2: Frontend Admin Drivers & Car Assignment UI
- [x] Update TypeScript types, API endpoints, query keys, and Zod schemas.
- [x] Build `AdminDriversPage.tsx`, wire route `/admin/drivers` in `App.tsx`, and add sidebar navigation in `AdminLayout.tsx`.
- [x] Update `AdminCarFormPage.tsx` with default `driver_required: true` toggle and driver selection dropdown (plus quick-add driver option).

### Phase 3: Public Website Driver Badge & Details
- [x] Update `CarCard.tsx` to display "With Driver (Mandatory)" badge when `driver_required` is true.
- [x] Update `CarDetailPage.tsx` and `BookCarPage.tsx` to display mandatory driver notice and assigned driver details.

### Phase 4: Documentation & Verification
- [x] Update `docs/openapi.yaml` with `/admin/drivers` and car `driver_required`/`driver` fields.
- [x] Add PHPUnit tests (driver CRUD, in-use 409, car creation with mandatory driver, public serialization) and Vitest tests.
- [x] Run `pint --test`, `php artisan test`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, and verify live API responses (Note: interactive Chrome UI check blocked because `chrome_devtools` could not connect to `DevToolsActivePort`).
