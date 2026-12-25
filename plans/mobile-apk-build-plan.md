# Plan: Start Backend & Build Testable Android APK

## Objective & Scope
Ensure the Laravel backend (plus MySQL & queue worker) is running and reachable from a physical Android device, configure the Flutter mobile app permissions/endpoint properly, and build an installable Android APK (`mobile/build/app/outputs/flutter-apk/app-release.apk` or `app-debug.apk`) for testing on mobile.

## Architecture & Impacted Files
- `plans/mobile-apk-build-plan.md` — this phased execution checklist.
- `mobile/android/app/src/main/AndroidManifest.xml` — verify/add `INTERNET` permission for release builds (and `usesCleartextTraffic` only if using HTTP LAN URL).
- Running background daemons:
  - MySQL 8.4.3 (`127.0.0.1:3306`)
  - Laravel API (`0.0.0.0:8000` so mobile devices can reach it)
  - Laravel Queue Worker
  - Optional Cloudflare quick tunnel (`trycloudflare.com`) so the APK works over both Wi-Fi and mobile data without firewall blocks.

## Phased Checklist

### Phase 1: Plan & Environment Checks
- [x] Create `plans/mobile-apk-build-plan.md`.
- [x] Verify MySQL, Laravel API, and Queue Worker status.
- [x] Check Android SDK / Java via `flutter doctor` and check `cloudflared` / PC LAN IP (`192.168.31.50`).
- [x] Inspect `mobile/android/app/src/main/AndroidManifest.xml`.

### Phase 2: Backend Reachability Setup
- [x] Restart Laravel API bound to `0.0.0.0:8000` and verify `/api/v1/site-settings` responds on `http://192.168.31.50:8000` (HTTP 200).
- [x] Check public tunnel availability (`cloudflared` not installed); use PC Wi-Fi LAN IP (`http://192.168.31.50:8000`).

### Phase 3: Android Manifest & APK Build
- [x] Ensure `android.permission.INTERNET`, `usesCleartextTraffic="true"`, app label, and `https`/`tel` `<queries>` are present in `mobile/android/app/src/main/AndroidManifest.xml`.
- [x] Build the Android APK using `flutter build apk --release --dart-define=API_BASE_URL=http://192.168.31.50:8000`.

### Phase 4: Verification & Delivery
- [x] Verify the APK file exists (`50.9 MB`), and verify the backend URL responds with HTTP 200.
- [x] Share the exact APK file path, backend URL, and installation instructions.
