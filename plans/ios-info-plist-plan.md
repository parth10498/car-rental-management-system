# Plan: Prepare iOS `Info.plist` for Xcode / Codemagic

## Objective & Scope
Update [Info.plist](file:///c:/Users/joney/Documents/Projects/car%20managment/mobile/ios/Runner/Info.plist) so the Flutter iOS build passes App Store/Xcode validation and does not crash when picking KYC documents or launching WhatsApp/Phone links. Zero impact on Android (`mobile/android/`).

## Impacted Files
- `plans/ios-info-plist-plan.md` — this phased checklist.
- `mobile/ios/Runner/Info.plist` — add display name, photo/camera usage descriptions, and URL query schemes.

## Phased Checklist

### Phase 1: Plan
- [x] Create `plans/ios-info-plist-plan.md`.

### Phase 2: Update `Info.plist`
- [x] Update `CFBundleDisplayName` to `RoyalDrive Rentals`.
- [x] Add `NSPhotoLibraryUsageDescription` and `NSCameraUsageDescription` for `image_picker` KYC uploads.
- [x] Add `LSApplicationQueriesSchemes` (`tel`, `https`) for `url_launcher` Call & WhatsApp actions.

### Phase 3: Verify
- [x] Validate `mobile/ios/Runner/Info.plist` is well-formed XML via PowerShell `[xml]`.
- [x] Mark all checklist items `[x]` and report completion.
