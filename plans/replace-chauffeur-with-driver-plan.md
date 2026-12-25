# Plan: Replace "Chauffeur" Wording with "Driver" Across UI

**Created Date**: 2026-12-24  
**Status**: Completed  
**Plan File**: `plans/replace-chauffeur-with-driver-plan.md`

---

## 1. Objective & Scope
Replace all instances of the word **"Chauffeur"** in the public website, admin panel UI, and frontend test suite with clearer **"Driver"** wording (`Driver mandatory`, `Assigned Driver`, `Drivers`, etc.) as requested by the user.

## 2. Architecture & Impacted Files
- `frontend/src/components/CarCard.tsx` — Update strip text from `Chauffeur mandatory` to `Driver mandatory`.
- `frontend/src/pages/public/CarDetailPage.tsx` — Update mandatory driver notice text (`professional driver`) and label (`Assigned Driver`).
- `frontend/src/pages/public/BookCarPage.tsx` — Update booking summary driver label (`Assigned Driver`) and fallback description (`dedicated driver`).
- `frontend/src/pages/admin/AdminDriversPage.tsx` — Update heading to `Drivers` and helper copy to use `driver` / `mandatory-driver`.
- `frontend/src/pages/admin/AdminCarFormPage.tsx` — Update helper copy (`verified driver`).
- `frontend/src/test/driverDisplay.test.tsx` — Update assertions to check for `Driver mandatory`.

## 3. Phased Checklist
### Phase 1: Public & Admin UI Copy Updates
- [x] Update `CarCard.tsx`, `CarDetailPage.tsx`, and `BookCarPage.tsx` copy from "Chauffeur" to "Driver".
- [x] Update `AdminDriversPage.tsx` and `AdminCarFormPage.tsx` copy from "Chauffeur" to "Driver".

### Phase 2: Tests & Verification
- [x] Update `frontend/src/test/driverDisplay.test.tsx` expectations.
- [x] Run `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build`.
