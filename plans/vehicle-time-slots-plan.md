# Plan: Dynamic Vehicle Time Slots (Admin Management, Fleet Assignment & Public Booking)

**Created Date**: 2026-12-24  
**Status**: Completed  
**Plan File**: `plans/vehicle-time-slots-plan.md`

---

## 1. Objective & Scope
Implement dynamic rental **Time Slots** (such as **3 Hours**, **6 Hours**, **12 Hours**, **24 Hours**, or any custom hour duration) managed in the Admin Panel, assignable per vehicle with optional slot-specific pricing, and selectable by customers on the public website when calculating quotes and submitting bookings.

## 2. Architecture & Impacted Files
- **Database & Models**:
  - `backend/database/migrations/2026_12_24_110001_create_time_slots_and_car_time_slots_tables.php` — Create `time_slots` table (`name`, `hours`, `slug`, `is_active`, `sort_order`), `car_time_slots` table (`car_id`, `time_slot_id`, nullable `rate`), and add `time_slot_id`, `slot_name_snapshot`, `slot_hours_snapshot` to `bookings`.
  - `backend/app/Models/TimeSlot.php`, `backend/app/Models/CarTimeSlot.php`, `backend/database/factories/TimeSlotFactory.php`
  - Update `backend/app/Models/Car.php`, `backend/app/Models/Booking.php`, `backend/database/seeders/FleetAndBookingSeeder.php`.
- **Backend API, FormRequests & Services**:
  - Dedicated FormRequests in `backend/app/Http/Requests/Admin/`: `TimeSlotIndexRequest`, `TimeSlotStoreRequest`, `TimeSlotUpdateRequest`, `TimeSlotDeleteRequest`.
  - Update `AdminCarStoreRequest.php`, `AdminCarUpdateRequest.php`, `CarQuoteRequest.php`, `BookingStoreRequest.php`, `CarIndexRequest.php`.
  - `backend/app/Http/Resources/TimeSlotResource.php`, `CarTimeSlotResource.php`; update `CarResource.php`, `PublicBookingResource.php`, `AdminBookingResource.php`.
  - `backend/app/Http/Controllers/Api/V1/Admin/TimeSlotController.php`; update `Public\TaxonomyController.php`, `Public\CarController.php`, `Admin\CarController.php`, `Admin\BookingController.php`.
  - Update `FleetService.php` (sync vehicle time slots & rates), `PricingService.php` (slot rate / proportional duration pricing), `BookingService.php` (validate & snapshot booking slot), and `backend/routes/api.php`.
- **Frontend**:
  - `frontend/src/types/api.ts`, `frontend/src/api/queryKeys.ts`, `frontend/src/api/endpoints.ts`, `frontend/src/schemas/forms.ts`.
  - `frontend/src/pages/admin/AdminTimeSlotsPage.tsx` — CRUD page at `/admin/time-slots` + navigation link in `AdminLayout.tsx` + route in `App.tsx`.
  - `frontend/src/pages/admin/AdminCarFormPage.tsx` — Checkboxes for active time slots + optional custom package price (`₹`) per slot.
  - `frontend/src/components/CarCard.tsx`, `frontend/src/pages/public/CarDetailPage.tsx`, `frontend/src/pages/public/BookCarPage.tsx`, `frontend/src/pages/public/BookingSuccessPage.tsx`, `frontend/src/pages/admin/AdminBookingDetailPage.tsx`.
- **Docs & Tests**:
  - `docs/openapi.yaml`, `backend/tests/Feature/TimeSlotTest.php`, `frontend/src/test/timeSlots.test.tsx`.

## 3. Phased Checklist
### Phase 1: Backend Schema, Models, Seeders, FormRequests & Services
- [x] Create migration for `time_slots`, `car_time_slots`, and booking snapshot columns, and run `php artisan migrate`.
- [x] Create `TimeSlot`, `CarTimeSlot`, `TimeSlotFactory`, update `Car`, `Booking`, and seed `3h`, `6h`, `12h`, `24h` slots in `FleetAndBookingSeeder`.
- [x] Create `TimeSlotIndexRequest`, `TimeSlotStoreRequest`, `TimeSlotUpdateRequest`, `TimeSlotDeleteRequest`, and `Admin\TimeSlotController`.
- [x] Create `TimeSlotResource`, `CarTimeSlotResource`, update `CarResource`, `PublicBookingResource`, `AdminBookingResource`, and `routes/api.php`.
- [x] Update `AdminCarStoreRequest`, `AdminCarUpdateRequest`, `CarQuoteRequest`, `BookingStoreRequest`, `FleetService`, `PricingService`, `BookingService`, and controllers.

### Phase 2: Frontend Admin Time Slots & Vehicle Slot Assignment
- [x] Update TypeScript types, query keys, API endpoints, and Zod schemas.
- [x] Build `AdminTimeSlotsPage.tsx` and wire route/sidebar navigation in `App.tsx` and `AdminLayout.tsx`.
- [x] Add Time Slots selection & custom package rates UI to `AdminCarFormPage.tsx`.

### Phase 3: Public Quote/Booking UI & Admin Booking Display
- [x] Display available time slots (`3h`, `6h`, `12h`, `24h`) on `CarCard.tsx`.
- [x] Add interactive Time Slot selector & server quote recalculation on `CarDetailPage.tsx` and `BookCarPage.tsx`.
- [x] Show booked time slot on `BookingSuccessPage.tsx` and `AdminBookingDetailPage.tsx`.

### Phase 4: OpenAPI Docs, Automated Tests & Verification
- [x] Document `/time-slots` and `/admin/time-slots` in `docs/openapi.yaml`.
- [x] Add backend PHPUnit tests (`TimeSlotTest.php`) and frontend Vitest tests (`timeSlots.test.tsx`).
- [x] Run `pint --test`, `php artisan test`, `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build`.
