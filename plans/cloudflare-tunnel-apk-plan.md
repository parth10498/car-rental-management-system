# Plan: Run Backend on Cloudflare Tunnel & Rebuild Global APK

## Objective & Scope
Expose the local Laravel backend (`http://127.0.0.1:8000`) over a public HTTPS **Cloudflare Quick Tunnel** (`https://*.trycloudflare.com`), verify API & media URLs over the tunnel, and rebuild the RoyalDrive Rentals Android release APK pointing to that public HTTPS URL so the APK works on any network (Wi-Fi or mobile data) everywhere.

## Impacted / Created Files
- `plans/cloudflare-tunnel-apk-plan.md` — this phased execution checklist.
- Running daemon: `cloudflared tunnel --url http://127.0.0.1:8000`.
- Rebuilt artifact: `mobile/build/app/outputs/flutter-apk/app-release.apk`.

## Phased Checklist

### Phase 1: Plan & Install `cloudflared`
- [x] Create `plans/cloudflare-tunnel-apk-plan.md`.
- [x] Located `cloudflared.exe` at `C:\Program Files (x86)\cloudflared\cloudflared.exe`.

### Phase 2: Start Cloudflare Quick Tunnel & Verify
- [x] Launch `cloudflared tunnel --url http://127.0.0.1:8000` as a background daemon (`task-2543`).
- [x] Capture `https://mozilla-xbox-vote-agencies.trycloudflare.com` and verify `/api/v1/site-settings` (`RoyalDrive Rentals`) and `/api/v1/cars?per_page=24` (`7` cars) return HTTP 200.

### Phase 3: Rebuild Android APK with Tunnel URL
- [x] Run `flutter build apk --release --dart-define=API_BASE_URL=https://mozilla-xbox-vote-agencies.trycloudflare.com` inside `mobile/`.
- [x] Verify APK file exists (`50.9 MB`) and report final size, path, and tunnel URL.
