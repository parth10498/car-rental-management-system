# Fix Plan: Admin Document Viewing via Authenticated Blob & API Guest Redirect Guard

**Created Date**: 2026-12-24  
**Approved Option**: Option 1 — Fetch documents via authenticated `apiClient` Blob + return JSON `401` for `api/*` in `bootstrap/app.php`  
**Investigation Reference**: `fixes/admin-document-view-login-route-investigation.md`  
**Status**: Completed

---

## 1. Objective & Impacted Files
- **`backend/bootstrap/app.php`**: Configure `$middleware->redirectGuestsTo(fn (Request $request) => $request->is('api/*') ? null : '/admin/login')` so unauthenticated browser or API requests to `/api/*` (even with `Accept: text/html`) throw `AuthenticationException` and render `401 UNAUTHENTICATED` JSON instead of calling `route('login')`.
- **`frontend/src/api/endpoints.ts`**: Replace raw URL link usage with an authenticated `openAdminDocument(apiPath, fallbackFilename)` helper using `apiClient.get(apiPath, { responseType: 'blob' })`, opening the Object URL in a new tab (with automatic download fallback if popups are blocked).
- **`frontend/src/pages/admin/AdminBookingDetailPage.tsx`**: Use interactive buttons calling `openAdminDocument` for Customer Driving License and Aadhaar Card.
- **`frontend/src/pages/admin/AdminDriversPage.tsx`**: Use interactive buttons calling `openAdminDocument` in both the Edit Driver form and Drivers Table for Driver License and Aadhaar Card.
- **Tests**:
  - `backend/tests/Feature/KycDocumentUploadTest.php`: Add test verifying an unauthenticated browser-style `GET` (`Accept: text/html`) to `/api/v1/admin/bookings/{id}/documents/driving_license` and `/api/v1/admin/drivers/{id}/documents/license` returns `401 UNAUTHENTICATED` JSON rather than crashing with `Route [login] not defined`.
  - `frontend/src/test/documentView.test.tsx`: Verify `openAdminDocument` fetches via `apiClient` with `responseType: 'blob'`, creates a blob URL, and opens/downloads cleanly.

## 2. Phased Checklist
### Phase 1: Backend Guest Redirect Guard
- [x] Update `backend/bootstrap/app.php` with `$middleware->redirectGuestsTo(...)`.

### Phase 2: Frontend Authenticated Document Viewer
- [x] Add `openAdminDocument` in `frontend/src/api/endpoints.ts`.
- [x] Update `AdminBookingDetailPage.tsx` and `AdminDriversPage.tsx` to use `openAdminDocument` buttons with loading/toast error handling.

### Phase 3: Tests & Full Verification
- [x] Add browser-`Accept: text/html` 401 regression test in `KycDocumentUploadTest.php` and frontend unit test in `documentView.test.tsx`.
- [x] Run `pint --test`, `php artisan test`, `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build`.
