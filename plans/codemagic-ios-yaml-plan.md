# Plan: Add `codemagic.yaml` for Cloud iOS & Android Builds

## Objective & Scope
Create `codemagic.yaml` at the repository root pointing to `working_directory: mobile` so Codemagic automatically detects the project and can build both:
- **iOS (`ios-unsigned-release`)**: macOS runner builds the Flutter iOS release app (`--no-codesign`), verifies `flutter analyze` & `flutter test`, and exports `RoyalDrive-ios-unsigned.ipa` + `Runner.app`.
- **Android (`android-release-apk`)**: builds a release APK (`app-release.apk`) in the cloud.

## Impacted / Created Files
- `plans/codemagic-ios-yaml-plan.md` — this phased checklist.
- `codemagic.yaml` — root Codemagic CI/CD configuration.

## Phased Checklist

### Phase 1: Plan
- [x] Create `plans/codemagic-ios-yaml-plan.md`.

### Phase 2: Create `codemagic.yaml`
- [x] Write `codemagic.yaml` at repository root with `ios-unsigned-release` and `android-release-apk` workflows.

### Phase 3: Commit & Push
- [x] Commit `codemagic.yaml` and `plans/codemagic-ios-yaml-plan.md` and push to `origin main`.
- [x] Report completion and next click step in Codemagic UI.
