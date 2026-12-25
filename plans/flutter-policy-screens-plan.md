# Plan: Terms & Conditions and Privacy Policy Screens in Flutter App

## Objective & Scope
Add dedicated **Privacy Policy** and **Terms & Conditions** screens to the RoyalDrive Rentals Flutter app (`mobile/`), matching the content in [PolicyPage.tsx](file:///c:/Users/joney/Documents/Projects/car%20managment/frontend/src/pages/public/PolicyPage.tsx) and the Editorial Luxury theme, accessible from:
- Tappable **booking terms** and **privacy policy** links inside the acceptance checkbox on `BookingScreen`.
- A **Legal & Policies** section on `ContactScreen`.

## Impacted / Created Files
- `plans/flutter-policy-screens-plan.md` — this phased checklist.
- `mobile/lib/screens/policy_screen.dart` *(new)* — reusable `PolicyScreen` supporting `PolicyKind.privacy` and `PolicyKind.terms`.
- `mobile/lib/screens/booking_screen.dart` — make "booking terms" and "privacy policy" tappable links opening `PolicyScreen`.
- `mobile/lib/screens/contact_screen.dart` — add a Legal & Policies card with Privacy Policy & Terms & Conditions rows.
- `mobile/test/app_test.dart` — add widget test verifying `PolicyScreen` renders both Privacy Policy and Terms & Conditions content.

## Phased Checklist

### Phase 1: Plan & Inspect Existing Copy
- [x] Create `plans/flutter-policy-screens-plan.md`.
- [x] Read `frontend/src/pages/public/PolicyPage.tsx`, `mobile/lib/screens/contact_screen.dart`, and `mobile/lib/screens/booking_screen.dart` checkbox block.

### Phase 2: Implement PolicyScreen & Wire Navigation
- [x] Create `mobile/lib/screens/policy_screen.dart`.
- [x] Wire tappable links in `mobile/lib/screens/booking_screen.dart`.
- [x] Wire Legal & Policies section in `mobile/lib/screens/contact_screen.dart`.

### Phase 3: Test, Analyze & Rebuild APK
- [x] Add widget test for `PolicyScreen` in `mobile/test/app_test.dart`.
- [x] Run `flutter analyze` and `flutter test` in `mobile/`.
- [x] Rebuild `app-release.apk` with `--dart-define=API_BASE_URL=http://192.168.31.50:8000` and verify.
