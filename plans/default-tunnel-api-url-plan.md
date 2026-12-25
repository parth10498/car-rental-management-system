# Plan: Set Temporary Default Backend Tunnel URL in Flutter Config

## Objective & Scope
Set `https://mozilla-xbox-vote-agencies.trycloudflare.com` as the temporary default `apiOrigin` in [config.dart](file:///c:/Users/joney/Documents/Projects/car%20managment/mobile/lib/core/config.dart) so iOS/Mac/Xcode/Codemagic builds work even when `--dart-define=API_BASE_URL=...` is omitted, while keeping `--dart-define=API_BASE_URL=...` as the highest-priority override.

## Impacted Files
- `plans/default-tunnel-api-url-plan.md` — this phased checklist.
- `mobile/lib/core/config.dart` — set default fallback URL to `https://mozilla-xbox-vote-agencies.trycloudflare.com`.

## Phased Checklist

### Phase 1: Plan
- [x] Create `plans/default-tunnel-api-url-plan.md`.

### Phase 2: Update Default API URL
- [x] Update `AppConfig.apiOrigin` in `mobile/lib/core/config.dart` to fall back to `https://mozilla-xbox-vote-agencies.trycloudflare.com` (still overridable by `--dart-define=API_BASE_URL=...`).

### Phase 3: Verify
- [x] Run `flutter analyze` and `flutter test` in `mobile/`.
- [x] Mark all checklist items `[x]` and report completion.
