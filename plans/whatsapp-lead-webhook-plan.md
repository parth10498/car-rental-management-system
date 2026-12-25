# Plan: Automatic Booking Lead Webhook for WhatsApp Alerts

## Objective & Scope
Implement an admin-configurable **WhatsApp Lead Webhook** pipeline so every submitted public booking request automatically POSTs a structured JSON payload (including a ready-to-send formatted `whatsapp_message`) from Laravel's background queue to any configured webhook URL (Make.com, n8n, Zapier, Pabbly, or a custom WhatsApp gateway). Includes an Admin Settings configuration card, a one-click **Send Test Lead** verification endpoint/action, and full backend & frontend test coverage.

---

## Architecture & Security Design
1. **Admin-Only Private Settings (Zero Public Exposure)**:
   - Keep `whatsapp_lead_webhook_enabled` (`bool`, default `false`), `whatsapp_lead_webhook_url` (`string`, default `''`), and `whatsapp_lead_webhook_secret` (`string`, default `''`) strictly inside `SettingsService::ADMIN_KEYS` (excluded from `SettingsService::PUBLIC_KEYS` so `/api/v1/site-settings` never exposes private webhook URLs or secrets).
2. **Independent Queued Webhook Dispatch**:
   - Extract `App\Services\WhatsAppLeadWebhookService` to build normalized booking lead payloads (`event: "booking.lead.created"`, `sent_at`, `admin_whatsapp_number`, `booking` summary, `pricing` breakdown with GST, and ready-to-forward `whatsapp_message` text) and send HTTP `POST` requests with `timeout(10)` and optional `X-Webhook-Secret` / HMAC-SHA256 `X-Webhook-Signature` headers.
   - Add `App\Jobs\SendWhatsAppLeadWebhookJob` (`$tries = 3`, `$backoff = 30`) triggered in `BookingService::submitGuestBooking()` inside `DB::afterCommit()` so webhook retries never duplicate admin notification emails or delay the guest's `201 Created` response.
3. **Admin Settings Test Trigger & Dedicated FormRequest**:
   - Add `POST /api/v1/admin/settings/test-webhook` backed by `SettingsController::testWebhook(SettingsWebhookTestRequest $request)` so admins can test their saved or draft webhook URL cleanly with a realistic sample booking lead payload before going live.
4. **Laravel Request Rule Compliance**:
   - Update `SettingsUpdateRequest` and add `SettingsWebhookTestRequest` in `app/Http/Requests/Admin/`; zero raw `Request` access in controllers.

---

## Impacted Files
### Backend (`backend/`)
- `database/seeders/SettingsSeeder.php` — add default values for webhook settings keys.
- `app/Services/SettingsService.php` — separate `ADMIN_KEYS` from `PUBLIC_KEYS` and add typed helper `whatsappLeadWebhookConfig()`.
- `app/Http/Requests/Admin/SettingsUpdateRequest.php` — validate `whatsapp_lead_webhook_enabled`, `whatsapp_lead_webhook_url`, `whatsapp_lead_webhook_secret`.
- `app/Http/Requests/Admin/SettingsWebhookTestRequest.php` *(new)* — authorize `settings.manage` and validate optional test webhook URL/secret overrides.
- `app/Services/WhatsAppLeadWebhookService.php` *(new)* — build booking lead JSON + `whatsapp_message` text and send signed HTTP POST requests.
- `app/Jobs/SendWhatsAppLeadWebhookJob.php` *(new)* — queued job loading booking relations and invoking `WhatsAppLeadWebhookService`.
- `app/Services/BookingService.php` — dispatch `SendWhatsAppLeadWebhookJob` safely in `DB::afterCommit()`.
- `app/Http/Controllers/Api/V1/Admin/SettingsController.php` — add `testWebhook(SettingsWebhookTestRequest $request)` action with audit logging.
- `routes/api.php` — register `POST /api/v1/admin/settings/test-webhook`.
- `tests/Feature/WhatsAppLeadWebhookTest.php` *(new)* — test admin-only privacy, booking webhook dispatch/payload, disabled-mode no-op, failure retry exception, and test-webhook endpoint.
- `tests/Feature/QueueAndCliTest.php` — assert `SendWhatsAppLeadWebhookJob` is dispatched on booking creation.

### Frontend (`frontend/`)
- `src/types/api.ts` — extend `SiteSettings` with optional admin-only webhook fields.
- `src/api/endpoints.ts` — add `testAdminWebhook(...)` endpoint helper.
- `src/pages/admin/AdminSettingsPage.tsx` — add **WhatsApp Auto-Lead Webhook** section (enable toggle, webhook URL, optional signing secret with show/hide toggle, setup tips for Make/n8n/Zapier, payload preview, and **Send Test Lead** button).
- `src/test/adminSettingsWebhook.test.tsx` *(new)* — test webhook settings toggle, save mutation, and test-webhook trigger in `AdminSettingsPage`.

---

## Phased Checklist

### Phase 1: Plan & Architecture
- [x] Inspect existing `SettingsService`, `SettingsController`, `SettingsUpdateRequest`, `BookingService`, `SendBookingNotificationJob`, and `AdminSettingsPage`.
- [x] Create this phased implementation plan (`plans/whatsapp-lead-webhook-plan.md`).

### Phase 2: Backend Webhook Service, Queue Job & Admin Endpoint
- [x] Update `SettingsSeeder.php`, `SettingsService.php`, and `SettingsUpdateRequest.php` to support private admin-only webhook keys.
- [x] Create `app/Services/WhatsAppLeadWebhookService.php` to format booking lead JSON + `whatsapp_message` text and dispatch HTTP POST requests.
- [x] Create `app/Jobs/SendWhatsAppLeadWebhookJob.php` and dispatch it in `BookingService.php` inside `DB::afterCommit()`.
- [x] Create `app/Http/Requests/Admin/SettingsWebhookTestRequest.php`, add `SettingsController::testWebhook()`, and register `POST /api/v1/admin/settings/test-webhook` in `routes/api.php`.

### Phase 3: Frontend Admin Settings UI & Types
- [x] Extend `SiteSettings` in `frontend/src/types/api.ts` and add `testAdminWebhook` in `frontend/src/api/endpoints.ts`.
- [x] Add the **WhatsApp Auto-Lead Webhook** panel (enable toggle, URL, optional secret, payload preview, and Test Webhook button) to `frontend/src/pages/admin/AdminSettingsPage.tsx`.

### Phase 4: Verification & Quality Checks
- [x] Write and run backend feature tests (`WhatsAppLeadWebhookTest.php`, updated `QueueAndCliTest.php`, full `phpunit` suite + `pint --test`).
- [x] Write and run frontend unit/UI tests (`adminSettingsWebhook.test.tsx`, full `vitest` suite, TypeScript `typecheck`, `lint`, and `vite build`).
- [x] Verify all checklist items in this file are marked `[x]` and deliver the final report.
