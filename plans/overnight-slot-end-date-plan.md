# Plan: Auto-Calculate Next-Day Return Date for Overnight Time Slots Without Charging 2 Days

**Created Date**: 2026-12-24  
**Status**: Completed  
**Plan File**: `plans/overnight-slot-end-date-plan.md`

---

## 1. Objective & Scope
When a customer selects a rental Time Slot (e.g., **3 Hours**, **6 Hours**, **12 Hours**, **24 Hours**) with a late-night pickup time (e.g., `26-12-2026` at `11:30 PM` + `12 Hours` → returns `27-12-2026` at `11:30 AM`), automatically set the booking's **Return Date (`end_date`)** to the next calendar day (`27-12-2026`) while keeping billing at **1 slot package** instead of 2 days.

## 2. Architecture & Impacted Files
- **Backend**:
  - `backend/app/Services/AvailabilityService.php` — In `resolveTimeWindow()`, compute the exact `end_at` and return date (`computed_end_date`) from `start_date + pickup_time + slotHours`, and handle `CarReservedDate` only for non-timed full-day bookings.
  - `backend/app/Services/PricingService.php` — When a `time_slot_id` with `pickup_time` is used for a single slot duration (even when crossing midnight into the next calendar date), charge `1` package (`rental_days = 1`) and return `end_date = computed_end_date`.
  - `backend/app/Services/BookingService.php` — Persist the computed return `end_date`, `end_time`, `start_at`, `end_at`, and reserve `CarReservedDate` only when `time_slot_id === null` (or `>= 24h` without pickup time).
- **Frontend**:
  - `frontend/src/utils/format.ts` — Add `computeSlotWindow(startDate, pickupTime, hours)` returning `{ endDate, endTime, dayOffset }`.
  - `frontend/src/pages/public/CarDetailPage.tsx` & `BookCarPage.tsx` — Automatically compute and sync `end_date` whenever a Time Slot (`3h`, `6h`, `12h`, `24h`) + `start_date` + `pickup_time` changes; display **Return Date & Time** clearly alongside `"1 package"` pricing label.
  - `frontend/src/pages/public/BookingSuccessPage.tsx`, `AdminBookingsPage.tsx`, `AdminBookingDetailPage.tsx` — Label single-package cross-midnight trips cleanly (`1 package` / time slot duration when `time_slot_name` is present).
- **Tests**:
  - `backend/tests/Feature/TimeSlotTest.php` — Test `11:30 PM` + `12 Hours` on `26 Dec` returns `end_date = 27 Dec`, `end_time = 11:30`, `rental_days = 1`, `total = 1 package price`, and blocks overlapping bookings on `27 Dec` morning while allowing `27 Dec` afternoon!
  - `frontend/src/test/timeSlots.test.tsx` — Test `computeSlotWindow('2026-12-26', '23:30', 12)` returns `{ endDate: '2026-12-27', endTime: '11:30', dayOffset: 1 }`.

## 3. Phased Checklist
### Phase 1: Backend Cross-Midnight Single-Package Pricing & Window Resolution
- [x] Update `AvailabilityService::resolveTimeWindow()` to compute `computed_end_date` cleanly from `start_date + pickup_time + hours`.
- [x] Update `PricingService::calculateQuote()` to treat single slot duration (`<= computed_end_date`) as 1 package (`rental_days = 1`) even when crossing midnight.
- [x] Update `BookingService::confirm()` to use `CarReservedDate` for non-timed full-day bookings and exact `start_at`/`end_at` locking for timed slot bookings.

### Phase 2: Frontend Auto-Return-Date Sync & Package Display
- [x] Add `computeSlotWindow` helper in `frontend/src/utils/format.ts`.
- [x] Update `CarDetailPage.tsx` and `BookCarPage.tsx` so choosing a Time Slot + `pickup_time` auto-sets `end_date` to the exact return date and clearly labels `1 package` pricing.
- [x] Update `BookingSuccessPage.tsx` / `AdminBookingsPage.tsx` duration labels for slot packages.

### Phase 3: Tests & Verification
- [x] Add overnight `11:30 PM + 12 Hours` test cases in `TimeSlotTest.php` and `timeSlots.test.tsx`.
- [x] Run `pint --test`, `php artisan test`, `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build`.
