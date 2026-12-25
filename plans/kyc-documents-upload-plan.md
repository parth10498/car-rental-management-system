# Plan: Customer & Driver KYC Documents Upload (Driving License & Aadhaar Card)

**Created Date**: 2026-12-24  
**Status**: Completed  
**Plan File**: `plans/kyc-documents-upload-plan.md`

---

## 1. Objective & Scope
Support secure upload, private storage, and admin-only viewing of **Aadhaar Card** and **Driving License** document images for both:
1. **Customer Bookings (`BookCarPage` / `POST /api/v1/bookings`)**:
   - Customers can upload their **Aadhaar Card** and/or **Driving License** image (JPEG/PNG/WebP/PDF up to 5 MB).
   - When booking a **Self-Drive vehicle (`driver_required === false`)**, uploading the **Driving License image is strictly required** (`422` validation error on backend + client validation error on frontend if missing).
   - When booking a **With-Driver vehicle (`driver_required === true`)**, either Aadhaar Card or Driving License is accepted on booking.
2. **Fleet Drivers (`AdminDriversPage` / `AdminCarFormPage` Quick-Add / `/admin/drivers`)**:
   - Admins can upload and replace **Driver License** and **Driver Aadhaar Card** document images when adding or editing a driver.
   - Admins can securely view uploaded driver & customer documents inside the Admin Panel (`AdminDriversPage` and `AdminBookingDetailPage`).

## 2. Security & Storage Design
- Store all Aadhaar Card and Driving License files on Laravel's **private `local` disk** (`storage/app/private/documents/bookings/...` and `documents/drivers/...`), never on public storage.
- Never include raw document URLs or storage paths in unauthenticated public API responses.
- Serve documents exclusively through authenticated, permission-gated admin endpoints (`GET /api/v1/admin/bookings/{booking}/documents/{type}` gated by `bookings.view`, and `GET /api/v1/admin/drivers/{driver}/documents/{type}` gated by `cars.manage`).

## 3. Architecture & Impacted Files
- **Database & Models**:
  - `backend/database/migrations/2026_12_24_140001_add_document_paths_to_drivers_and_bookings.php` — Add `license_document_path`, `aadhaar_document_path` to `drivers`, and `aadhaar_document_path`, `driving_license_document_path` to `bookings`.
  - Update `backend/app/Models/Driver.php` and `backend/app/Models/Booking.php`.
- **Backend Requests, Services, Controllers & Resources**:
  - Dedicated FormRequests: `BookingDocumentShowRequest.php`, `DriverDocumentShowRequest.php`; update `BookingStoreRequest.php` (`withValidator` requiring `driving_license_document` when `!$car->driver_required`), `DriverStoreRequest.php`, `DriverUpdateRequest.php`.
  - New `DocumentStorageService.php` (validates file bytes/MIME `jpg/png/webp/pdf`, stores/replaces/deletes on private `local` disk cleanly without duplicates).
  - Update `BookingService.php`, `Admin\DriverController.php`, `Admin\BookingController.php`, `DriverResource.php`, `AdminBookingResource.php`, `PublicBookingResource.php`, and `backend/routes/api.php`.
- **Frontend**:
  - Update `frontend/src/types/api.ts`, `frontend/src/api/endpoints.ts` (`submitGuestBooking` supporting `FormData` cleanly, `createAdminDriver`/`updateAdminDriver` supporting `FormData`, document URL helpers).
  - Update `frontend/src/pages/public/BookCarPage.tsx` (Aadhaar Card & Driving License upload inputs; strictly required Driving License for self-drive; preview file name + size + validation).
  - Update `frontend/src/pages/public/BookingSuccessPage.tsx` (confirm uploaded document badges).
  - Update `frontend/src/pages/admin/AdminDriversPage.tsx` (upload License & Aadhaar document images on create/edit + View buttons in drivers table) and `AdminCarFormPage.tsx` Quick-Add Driver.
  - Update `frontend/src/pages/admin/AdminBookingDetailPage.tsx` (show Customer KYC Documents panel with View/Download links).
- **Docs & Tests**:
  - Update `docs/openapi.yaml`, `backend/tests/Feature/BookingLifecycleTest.php`, `backend/tests/Feature/QueueAndCliTest.php`, new `backend/tests/Feature/KycDocumentUploadTest.php`, and `frontend/src/test/bookingForm.test.tsx`.

## 4. Phased Checklist
### Phase 1: Backend Private Document Storage, Migration, Validation & Endpoints
- [x] Create migration adding document path columns to `drivers` and `bookings`, and run `php artisan migrate`.
- [x] Build `DocumentStorageService.php`, update `Driver.php`, `Booking.php`, `DriverStoreRequest`, `DriverUpdateRequest`, `BookingStoreRequest`, `BookingDocumentShowRequest`, and `DriverDocumentShowRequest`.
- [x] Update `BookingService.php`, `Admin\DriverController.php`, `Admin\BookingController.php`, resources, and `routes/api.php`.

### Phase 2: Frontend Booking & Admin Driver Document Uploads
- [x] Update `types/api.ts` and `api/endpoints.ts` (`FormData` submission for guest bookings & admin drivers + admin document URL helpers).
- [x] Update `BookCarPage.tsx` (Aadhaar & Driving License file uploads, required License validation when `!car.driver_required`) and `BookingSuccessPage.tsx`.
- [x] Update `AdminDriversPage.tsx` (License & Aadhaar file uploads + view buttons) and `AdminBookingDetailPage.tsx` (Customer KYC Documents viewer).

### Phase 3: Docs, Automated Tests & Verification
- [x] Update `docs/openapi.yaml` and add `KycDocumentUploadTest.php` + update `BookingLifecycleTest.php`, `QueueAndCliTest.php`, and `bookingForm.test.tsx`.
- [x] Run `pint --test`, `php artisan test`, `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build`.
