# Fix Plan: Admin Panel Fleet Image Upload (Option 1)

## Approved Solution
Implement **Option 1** from [admin-fleet-image-upload-investigation.md](./admin-fleet-image-upload-investigation.md):
1. Ensure CSRF cookie refresh before uploading car images (`ensureCsrfCookie()`).
2. Extract and display specific backend validation errors (`apiErr.errors`) instead of masking them behind a generic message.
3. Enable selecting and previewing photos directly on **Add New Vehicle** (`/admin/cars/new`) and auto-upload queued photos immediately after `createAdminCar` succeeds (redirecting to `/admin/cars/:id/edit` afterward).
4. Add client-side validation (JPEG/PNG/WebP, max 5 MB per file, max 8 total images per vehicle), photo count indicator (`X / 8 uploaded`), and disable upload input while uploading.

## Impacted Files
- `frontend/src/api/endpoints.ts` — call `await ensureCsrfCookie()` in `uploadCarImages()`.
- `frontend/src/pages/admin/AdminCarFormPage.tsx` — add queued-photo state/previews for create mode, auto-upload queued photos on vehicle creation, surface detailed inline & toast error messages for both client and server validation, show `X / 8` count, and disable input while uploading.
- `frontend/src/test/adminCarImageUpload.test.tsx` *(new)* — verify queued photo upload on create mode, detailed validation error surfacing, and client-side size/type checks.

## Phased Checklist

### Phase 1: Plan
- [x] Create this fix implementation plan (`fixes/admin-fleet-image-upload-fix-plan.md`).

### Phase 2: Implement Option 1 Fix
- [x] Update `uploadCarImages()` in `frontend/src/api/endpoints.ts` to call `await ensureCsrfCookie()` before sending `FormData`.
- [x] Update `frontend/src/pages/admin/AdminCarFormPage.tsx` to:
  - Support queuing, previewing, and removing photos on `/admin/cars/new` and automatically uploading them after creating the vehicle.
  - Validate file MIME type (`image/jpeg`, `image/png`, `image/webp`), file size (`<= 5 MB`), and total count (`<= 8` photos per car) client-side.
  - Surface exact backend field error messages (`apiErr.errors`) inline and via toast notification.
  - Show current photo count (`X / 8`) and disable file input while uploading.

### Phase 3: Tests & Verification
- [x] Add `frontend/src/test/adminCarImageUpload.test.tsx`.
- [x] Run `npm run typecheck`, `npm run lint`, `npx vitest run src/test/adminCarImageUpload.test.tsx`, and `npm run build` in `frontend/`.
- [x] Mark all checklist items `[x]` and deliver the final report.
