# Plan: Customer Pickup Location & Driver Dispatch Integration

**Created Date**: 2026-12-24  
**Status**: Completed  
**Plan File**: `plans/driver-customer-pickup-location-plan.md`

---

## 1. Objective & Scope
Make the customer's **Pickup Location** explicit and actionable for **With-Driver** rentals across booking, confirmation, and admin dispatch:
- Highlight **Customer Pickup Location (for Driver)** on the booking form when the vehicle includes a driver (`driver_required`), with an optional **Google Maps Pin / Location URL** (`pickup_map_url`) and **"Use Current GPS Location"** helper (plus **"Use Showroom Address"** quick-fill for self-drive vehicles).
- Return `pickup_address`, `pickup_map_url`, and driver summary on `PublicBookingResource` and `AdminBookingResource` (including assigned driver `name` & `phone` for admin).
- Show a **Driver Dispatch & Customer Pickup** panel on `AdminBookingDetailPage` (with clickable Google Maps link and one-click WhatsApp dispatch message to the driver) and show pickup location on `AdminBookingsPage` and `BookingSuccessPage`.

## 2. Architecture & Impacted Files
- **Database & Models**:
  - `backend/database/migrations/2026_12_24_130001_add_pickup_map_url_to_bookings.php` — Add `pickup_map_url` (`string(500)` nullable) to `bookings`.
  - Update `backend/app/Models/Booking.php`.
- **Backend Requests, Services, Controllers & Resources**:
  - Update `BookingStoreRequest.php` (validate optional `pickup_map_url` HTTP/HTTPS URL), `BookingService.php` (persist `pickup_map_url` and include in canonical hash), `Admin\BookingController.php` (eager-load `car.driver`), `AdminBookingResource.php` (expose `pickup_map_url` and `car.driver_required` + `car.driver`), and `PublicBookingResource.php` (expose `pickup_address`, `pickup_map_url`, `driver_required`, `driver_name`).
- **Frontend**:
  - Update `frontend/src/types/api.ts`, `frontend/src/schemas/forms.ts`, `frontend/src/pages/public/BookCarPage.tsx`, `frontend/src/pages/public/BookingSuccessPage.tsx`, `frontend/src/pages/admin/AdminBookingDetailPage.tsx`, and `frontend/src/pages/admin/AdminBookingsPage.tsx`.
- **Docs & Tests**:
  - Update `docs/openapi.yaml`, `backend/tests/Feature/TimeSlotTest.php` / `BookingLifecycleTest.php`, and `frontend/src/test/bookingForm.test.tsx`.

## 3. Phased Checklist
### Phase 1: Backend Schema, Validation & Resource Enrichment
- [x] Create migration adding `pickup_map_url` to `bookings` and run `php artisan migrate`.
- [x] Update `Booking.php`, `BookingStoreRequest.php`, `BookingService.php`, `Admin\BookingController.php`, `AdminBookingResource.php`, and `PublicBookingResource.php`.

### Phase 2: Frontend Customer Pickup UI & Admin Driver Dispatch Panel
- [x] Update `types/api.ts` and `schemas/forms.ts` for `pickup_map_url` and admin driver dispatch fields.
- [x] Enhance `BookCarPage.tsx` with With-Driver Customer Pickup Location guidance, optional Google Maps link, GPS quick-fill, and showroom quick-fill for self-drive.
- [x] Update `BookingSuccessPage.tsx`, `AdminBookingDetailPage.tsx` (Driver Dispatch card + Map link + WhatsApp to Driver), and `AdminBookingsPage.tsx`.

### Phase 3: Docs, Tests & Verification
- [x] Update `docs/openapi.yaml` and add backend/frontend test assertions for `pickup_map_url` & driver dispatch info.
- [x] Run `pint --test`, `php artisan test`, `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build`.
