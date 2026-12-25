# Fix Plan: Codemagic "No artifacts were found"

## Root Cause
In [codemagic.yaml](file:///c:/Users/joney/Documents/Projects/car%20managment/codemagic.yaml), both workflows set `working_directory: mobile`. Codemagic evaluates `artifacts:` paths relative to `working_directory`, so `mobile/build/...` resolved to `mobile/mobile/build/...`, causing `== Gathering artifacts == No artifacts were found` even though Xcode compiled `Runner.app` (17.8 MB) and passed all 6 tests.

## Fix Applied (Per User Instruction)
- **iOS (`ios-unsigned-release`)**: Package `Runner.app` into `$CM_BUILD_DIR/artifacts/RoyalDrive-ios-unsigned.ipa` and collect `$CM_BUILD_DIR/artifacts/*.ipa`.
- **Android (`android-release-apk`)**: Update artifact glob from `mobile/build/app/outputs/flutter-apk/*.apk` to `build/app/outputs/flutter-apk/*.apk` so it matches `working_directory: mobile`.

## Phased Checklist
- [x] Document root cause and create `fixes/codemagic-artifact-path-fix-plan.md`.
- [x] Update `codemagic.yaml` artifact packaging & paths.
- [x] Commit and push `codemagic.yaml` and this plan file to `origin main`.
