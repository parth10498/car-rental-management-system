# Plan: Dynamic GST % Setting & Booking Pricing Calculation

**Created Date**: 2026-12-24  
**Status**: Completed  
**Plan File**: `plans/dynamic-gst-settings-pricing-plan.md`

---

## 1. Objective & Scope
Add a **GST (%)** configuration section in the Admin Panel Settings (`/admin/settings`) and automatically compute, store, and display GST across live quotes, guest booking submissions, booking confirmations, and admin booking price snapshots.

## 2. Architecture & Impacted Files
- **Database & Models**:
  - `backend/database/migrations/2026_12_24_150001_add_gst_columns_to_bookings.php` — Add `gst_percent_snapshot` (`decimal(5,2)` default `0.00`) and `gst_amount` (`decimal(12,2)` default `0.00`) to `bookings`.
  - Update `backend/app/Models/Booking.php`.
- **Backend Settings, Services & Resources**:
  - Update `SettingsSeeder.php` (add `'gst_percent' => 0` default), `SettingsService.php` (allowlist `'gst_percent'`, add `gstPercent(): float`), and `SettingsUpdateRequest.php` (`'gst_percent' => ['sometimes', 'numeric', 'min:0', 'max:100']`).
  - Update `PricingService.php` (`calculateQuote` computes `gst_percent`, `gst_amount`, and GST-inclusive `total`), `BookingService.php` (persist `gst_percent_snapshot` and `gst_amount`), `PublicBookingResource.php`, and `AdminBookingResource.php`.
- **Frontend**:
  - Update `frontend/src/types/api.ts` (`SiteSettings.gst_percent`, `Quote.gst_percent/gst_amount`, `PublicBookingConfirmation` & `AdminBooking` GST snapshot fields).
  - Update `frontend/src/pages/admin/AdminSettingsPage.tsx` — Dedicated **Tax & GST Configuration** section with `GST (%)` input (`0..100`, step `0.01`), quick-select slab buttons (`0%`, `5%`, `12%`, `18%`, `28%`), and live example preview.
  - Update `CarDetailPage.tsx`, `BookCarPage.tsx`, `BookingSuccessPage.tsx`, and `AdminBookingDetailPage.tsx` to display Subtotal, GST (`%` & amount), and Total when GST > 0.
- **Docs & Tests**:
  - Update `docs/openapi.yaml`, add `backend/tests/Feature/GstPricingTest.php`, and update/add Vitest test in `frontend/src/test/bookingForm.test.tsx`.

## 3. Phased Checklist
### Phase 1: Backend GST Setting, Migration, Pricing & Booking Snapshots
- [x] Create migration adding `gst_percent_snapshot` & `gst_amount` to `bookings` and run `php artisan migrate`.
- [x] Update `Setting` defaults/service/request (`gst_percent`) and `Booking.php`.
- [x] Update `PricingService.php`, `BookingService.php`, `PublicBookingResource.php`, and `AdminBookingResource.php`.

### Phase 2: Frontend Admin GST Settings UI & Price Breakdowns
- [x] Update TypeScript interfaces in `frontend/src/types/api.ts`.
- [x] Add **Tax & GST Configuration** section to `AdminSettingsPage.tsx`.
- [x] Display GST line item cleanly in `CarDetailPage.tsx`, `BookCarPage.tsx`, `BookingSuccessPage.tsx`, and `AdminBookingDetailPage.tsx`.

### Phase 3: Docs, Tests & Verification
- [x] Update `docs/openapi.yaml` and add `GstPricingTest.php` + frontend GST test assertions.
- [x] Run `pint --test`, `php artisan test`, `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build`.
