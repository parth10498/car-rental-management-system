# Plan: Update WhatsApp Number & Hide Webhook Section in Admin Settings

## Objective & Scope
1. Update the WhatsApp number across live settings and frontend fallback constants to **`+919712165616`** (`9712165616`).
2. Hide the **WhatsApp Auto-Lead Webhook** configuration section from the Admin Settings UI (`AdminSettingsPage.tsx`) while keeping the backend webhook job, service, API endpoint, and stored settings intact and active in the background.

## Impacted Files
- **Live DB (`settings` table)**: Update `whatsapp_number` to `+919712165616`.
- `frontend/src/layouts/PublicLayout.tsx` — update fallback phone/WhatsApp constant to `+919712165616`.
- `frontend/src/pages/public/HomePage.tsx` — update fallback WhatsApp constant to `+919712165616` if present.
- `frontend/src/pages/admin/AdminSettingsPage.tsx` — remove/hide the rendered **WhatsApp Auto-Lead Webhook** card from the settings form (removing unused imports/state/mutation cleanly so TypeScript & lint stay error-free).
- `frontend/src/test/adminSettingsWebhook.test.tsx` — verify the webhook section is hidden in `AdminSettingsPage`.
- `frontend/src/test/formatAndComponents.test.tsx` — align the `buildWhatsAppUrl` test input with `+91 97121 65616` to match the existing expected URL (`https://wa.me/919712165616?text=Hello%20World`).

## Phased Checklist

### Phase 1: Plan
- [x] Search for remaining `+919825012345` references across backend and frontend.
- [x] Create this phased plan (`plans/update-whatsapp-and-hide-webhook-ui-plan.md`).

### Phase 2: Apply Updates
- [x] Update live DB `settings.whatsapp_number` to `+919712165616`.
- [x] Update fallback number in `PublicLayout.tsx` (and `HomePage.tsx` if present).
- [x] Hide the WhatsApp Auto-Lead Webhook section from `AdminSettingsPage.tsx` (clean up unused imports/state).
- [x] Update `adminSettingsWebhook.test.tsx` and `formatAndComponents.test.tsx`.

### Phase 3: Verification
- [x] Run `npm run typecheck`, `npm run lint`, `npm test -- --run`, and `npm run build` in `frontend/`.
- [x] Mark all checklist items `[x]` and report completion.
