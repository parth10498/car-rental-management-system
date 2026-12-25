# Fix Plan: Fleet `per_page` Limit (Option 1) & Occasions Loading

## Approved Option
**Option 1**: Update `perPage: 30` to `perPage: 24` in [fleet_screen.dart](file:///c:/Users/joney/Documents/Projects/car%20managment/mobile/lib/screens/fleet_screen.dart) so the Flutter app complies with Laravel's `CarIndexRequest` rule (`max:24`), plus verify why the **All Occasions** list was empty (`Future.wait` in `_initLoad()` aborted before setting `_categories` and `_occasions` when `fetchCars(perPage: 30)` threw HTTP `422`).

## Impacted Files
- `mobile/lib/screens/fleet_screen.dart` — lines 55 & 84 (`perPage: 30` → `perPage: 24`).
- `mobile/build/app/outputs/flutter-apk/app-release.apk` — rebuilt release APK.

## Phased Checklist

### Phase 1: Verify Occasions Root Cause & Create Fix Plan
- [x] Confirm `/api/v1/occasions` response shape matches `Occasion.fromJson`.
- [x] Create `fixes/fleet-per-page-limit-fix-plan.md`.

### Phase 2: Apply Approved Fix
- [x] Change `perPage: 30` to `perPage: 24` in `_initLoad()` and `_applyFilters()` inside `mobile/lib/screens/fleet_screen.dart`.

### Phase 3: Verify & Rebuild APK
- [x] Run `flutter analyze` and `flutter test` in `mobile/`.
- [x] Rebuild `app-release.apk` with `--dart-define=API_BASE_URL=http://192.168.31.50:8000`.
- [x] Verify APK file and report completion to the user.
