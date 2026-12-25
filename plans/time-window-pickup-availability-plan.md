# Plan: Vehicle Pickup Time & Hourly Unavailable Window Tracking

**Created Date**: 2026-12-24  
**Status**: Completed  
**Plan File**: `plans/time-window-pickup-availability-plan.md`

---

## 1. Objective & Scope
Allow customers and admins to specify **exact pickup time** (`pickup_time`, e.g. `10:00`) when booking a vehicle time slot (`3h`, `6h`, `12h`, `24h`) or rental date, automatically compute the **return time** (`end_time` / `start_at` to `end_at`), detect overlapping time-window conflicts (while permitting non-overlapping hourly slots on the same day), and clearly display **when the fleet vehicle is away / busy** on both the public website and admin console.

## 2. Architecture & Impacted Files
- **Database & Models**:
  - `backend/database/migrations/2026_12_24_120001_add_pickup_time_and_window_to_bookings.php` — Add `pickup_time` (`string(5)` nullable), `end_time` (`string(5)` nullable), `start_at` (`dateTime` nullable), `end_at` (`dateTime` nullable) and composite index `['car_id', 'status', 'start_at', 'end_at']` on `bookings`.
  - Update `backend/app/Models/Booking.php`.
- **Backend Services, Requests, Controllers & Resources**:
  - Update `AvailabilityService.php` — Resolve exact time windows (`start_at`, `end_at`, `pickup_time`, `end_time`), check hourly/block overlaps under row lock (`assertWindowAvailable`), and return `unavailable_windows` (PII-free) alongside `unavailable_dates`.
  - Update `PricingService.php` — Include `pickup_time`, `end_time`, `start_at`, `end_at` in quotes.
  - Update `BookingService.php` — Store pickup/end time snapshots on submission, lock car and check time-window overlaps on `confirm()` & `createBlock()`, reserving full-day `car_reserved_dates` for full-day / `>=24h` bookings and time-window locking for `<24h` bookings.
  - Update `CarQuoteRequest.php`, `BookingStoreRequest.php`, `Public\CarController.php`, `PublicBookingResource.php`, `AdminBookingResource.php`, `Admin\CalendarController.php`, `FleetAndBookingSeeder.php`.
- **Frontend**:
  - Update `frontend/src/types/api.ts`, `frontend/src/api/endpoints.ts`, `frontend/src/schemas/forms.ts`, `frontend/src/utils/format.ts` (time formatting helper e.g. `10:00 AM`).
  - Update `frontend/src/pages/public/CarDetailPage.tsx` & `BookCarPage.tsx` — Add Pickup Time selector, display exact Trip Window (`10:00 AM – 01:00 PM`), display busy/unavailable hours for the selected date, and guard against overlapping hourly windows.
  - Update `frontend/src/pages/public/BookingSuccessPage.tsx`, `frontend/src/pages/admin/AdminBookingDetailPage.tsx`, `frontend/src/pages/admin/AdminBookingsPage.tsx`.
- **Docs & Tests**:
  - Update `docs/openapi.yaml`, `backend/tests/Feature/TimeSlotTest.php`, and `frontend/src/test/timeSlots.test.tsx`.

## 3. Phased Checklist
### Phase 1: Backend Time Window Schema, Availability & Conflict Locking
- [x] Create migration adding `pickup_time`, `end_time`, `start_at`, `end_at` to `bookings` and run `php artisan migrate`.
- [x] Update `Booking.php`, `AvailabilityService.php`, `PricingService.php`, and `BookingService.php` for exact hourly window calculation and overlap enforcement.
- [x] Update `CarQuoteRequest.php`, `BookingStoreRequest.php`, `Public\CarController.php`, `PublicBookingResource.php`, `AdminBookingResource.php`, `Admin\CalendarController.php`, and `FleetAndBookingSeeder.php`.

### Phase 2: Frontend Pickup Time Picker & Busy-Hours Display
- [x] Update `types/api.ts`, `api/endpoints.ts`, `schemas/forms.ts`, and `utils/format.ts`.
- [x] Add Pickup Time selector, live Trip Window readout, and "Busy Hours on Selected Date" UI to `CarDetailPage.tsx` and `BookCarPage.tsx`.
- [x] Display pickup/return time on `BookingSuccessPage.tsx`, `AdminBookingDetailPage.tsx`, and `AdminBookingsPage.tsx`.

### Phase 3: Documentation & Full Verification
- [x] Update `docs/openapi.yaml` and add hourly overlap / non-overlapping booking tests in `TimeSlotTest.php` and `timeSlots.test.tsx`.
- [x] Run `pint --test`, `php artisan test`, `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build`.
