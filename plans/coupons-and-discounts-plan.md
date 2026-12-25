# Plan: Coupons & Discount Offers (Admin Panel + Quote/Booking Calculation)

## Objective & Scope
Add end-to-end **coupon codes & discount offers** managed from the Admin Panel and applied authoritatively during vehicle quote calculation and guest booking submission (including percentage & fixed-amount discounts, optional max discount cap, minimum booking subtotal, validity date range, usage limit, active toggle, GST calculated on post-discount taxable subtotal, and immutable coupon snapshots on bookings).

## Pricing Calculation Formula
1. `subtotal` = `daily_rate_or_slot_rate × billing_units`
2. If a valid `coupon_code` is provided:
   - `discount` = `percent` (`subtotal × value / 100`, capped at `max_discount` if set) or `fixed` (`value`), always capped at `subtotal`.
3. `taxable_amount` = `max(0, subtotal - discount)`
4. `gst_amount` = `taxable_amount × gst_percent / 100`
5. `total` = `max(0, taxable_amount + gst_amount + fees)`

## Impacted Files
### Backend (`backend/`)
- `database/migrations/2026_12_24_150000_create_coupons_table.php` *(new)* — `coupons` table + `coupon_id` / `coupon_code_snapshot` on `bookings`.
- `app/Models/Coupon.php` *(new)* — model with casts, `scopeActive()`, `scopeAvailable()`, `bookings()`, `evaluateForSubtotal()`.
- `database/factories/CouponFactory.php` *(new)* — factory for tests.
- `app/Models/Booking.php` — add `coupon_id`, `coupon_code_snapshot`, and `coupon()` relation.
- `app/Http/Resources/CouponResource.php` *(new)* — clean JSON resource for admin & public coupon payloads.
- `app/Http/Resources/PublicBookingResource.php` & `app/Http/Resources/BookingResource.php` — include `coupon_code_snapshot`.
- `app/Http/Requests/Admin/CouponIndexRequest.php` *(new)*
- `app/Http/Requests/Admin/CouponStoreRequest.php` *(new)*
- `app/Http/Requests/Admin/CouponUpdateRequest.php` *(new)*
- `app/Http/Requests/Admin/CouponDeleteRequest.php` *(new)*
- `app/Http/Controllers/Api/V1/Admin/CouponController.php` *(new)* — full CRUD with audit logging (`cars.manage` or `settings.manage` permission).
- `app/Http/Controllers/Api/V1/Public/TaxonomyController.php` — add `coupons(TaxonomyPublicIndexRequest $request)` returning only active, valid, non-exhausted offers.
- `app/Http/Requests/Public/CarQuoteRequest.php` & `app/Http/Requests/Public/BookingStoreRequest.php` — accept optional `coupon_code`.
- `app/Http/Controllers/Api/V1/Public/CarController.php` — pass `coupon_code` to `PricingService::calculateQuote()`.
- `app/Services/PricingService.php` — resolve coupon, calculate discount & post-discount GST, and include `coupon_id`, `coupon_code`, `coupon_name`, `discount_type`, `discount_value`, and `coupon_error` in the quote array.
- `app/Services/BookingService.php` — pass `coupon_code` to quote, reject invalid coupons on submission (`422`), persist `coupon_id` / `coupon_code_snapshot` / `discount`, and atomically increment `used_count` inside the transaction.
- `routes/api.php` — register `GET /v1/coupons` and admin CRUD routes `/v1/admin/coupons`.
- `tests/Feature/CouponDiscountTest.php` *(new)* — test admin CRUD, percentage + max cap + min subtotal + fixed discount + post-discount GST calculation, expiry/usage-limit rejection, and booking snapshot + `used_count` increment.

### Frontend (`frontend/src/`)
- `types/api.ts` — add `Coupon`, extend `Quote`, `PublicBookingConfirmation`, and `Booking`.
- `api/queryKeys.ts` & `api/endpoints.ts` — add admin CRUD helpers and `fetchPublicCoupons`.
- `pages/admin/AdminCouponsPage.tsx` *(new)* — Stitch **Editorial Luxury** CRUD page for coupons & offers (create/edit form, status toggle, usage counter, copy code, `PaginationControls`, `ConfirmDialog`).
- `layouts/AdminLayout.tsx` & `app/App.tsx` — add **Coupons & Offers** sidebar link (`/admin/coupons`).
- `pages/public/CarDetailPage.tsx` — add **Coupon / Promo Code** input + Apply/Remove button + live discount row + pass `coupon_code` into booking link.
- `pages/public/BookCarPage.tsx` — add **Coupon / Promo Code** input + Apply/Remove button + live discount row + submit `coupon_code`.
- `pages/public/BookingSuccessPage.tsx` — display applied coupon code & discount savings row.
- `test/couponPricing.test.tsx` *(new)* — verify `AdminCouponsPage` CRUD list/form rendering and `CarDetailPage` coupon apply/discount UI.

## Phased Checklist

### Phase 1: Plan
- [x] Inspect `PricingService`, `CarQuoteRequest`, `BookingStoreRequest`, `CarController`, `BookingService`, and `PublicBookingResource`.
- [x] Create this phased plan (`plans/coupons-and-discounts-plan.md`).

### Phase 2: Backend Schema, Model, Service & API
- [x] Create migration `create_coupons_table`, `Coupon` model, `CouponFactory`, and update `Booking` model.
- [x] Update `PricingService`, `CarQuoteRequest`, `BookingStoreRequest`, `Public/CarController`, `BookingService`, and booking resources.
- [x] Create `CouponResource`, dedicated FormRequests (`CouponIndexRequest`, `CouponStoreRequest`, `CouponUpdateRequest`, `CouponDeleteRequest`), `Admin/CouponController`, public `TaxonomyController::coupons()`, and register routes in `routes/api.php`.
- [x] Run migration on live MySQL DB.

### Phase 3: Frontend Admin & Public Coupon UI
- [x] Update `types/api.ts`, `queryKeys.ts`, and `endpoints.ts`.
- [x] Create `AdminCouponsPage.tsx` and wire route + sidebar link in `App.tsx` & `AdminLayout.tsx`.
- [x] Add coupon input & discount breakdown to `CarDetailPage.tsx`, `BookCarPage.tsx`, and `BookingSuccessPage.tsx`.

### Phase 4: Tests & Verification
- [x] Write and run backend `CouponDiscountTest.php` + full `php artisan test` + `pint --test`.
- [x] Write and run frontend `couponPricing.test.tsx` + `typecheck`, `lint`, `vitest`, and `vite build`.
- [x] Mark all checklist items `[x]` and deliver the final report.
