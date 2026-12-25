# Plan: Interactive Slot Selection & Live Price Update on Vehicle Cards

**Created Date**: 2026-12-24  
**Status**: Completed  
**Plan File**: `plans/clickable-card-slot-pricing-plan.md`

---

## 1. Objective & Scope
Make the **3h, 6h, 12h, 24h** slot chips on vehicle cards (`CarCard`) clickable buttons that immediately update the displayed price and unit label on the card, and forward the selected `time_slot_id` into `View Details` and `Book Now` links. Also make the **Available Time Slots** tiles on `CarDetailPage` clickable so clicking them selects that slot and updates the live price quote.

## 2. Architecture & Impacted Files
- `frontend/src/components/CarCard.tsx` — Convert slot chips into stateful interactive `<button>` controls; update header price (`effective_rate`) and label (`/ <slot.name>` vs `per day`); append `time_slot_id` to detail/book link query strings.
- `frontend/src/pages/public/CarDetailPage.tsx` — Make **Available Time Slots** cards interactive buttons synced with `timeSlotId`.
- `frontend/src/test/timeSlots.test.tsx` — Add interactive click tests verifying price and label updates when switching between `3h`, `6h`, `12h`, and `24h`, and check link query params.

## 3. Phased Checklist
### Phase 1: Interactive Card & Detail Slot Controls
- [x] Make `3h`, `6h`, `12h`, `24h` chips clickable in `CarCard.tsx` with instant price/label updates and `time_slot_id` link forwarding.
- [x] Make **Available Time Slots** tiles clickable in `CarDetailPage.tsx` to sync with the quote calculator.

### Phase 2: Tests & Verification
- [x] Add interactive click test assertions in `frontend/src/test/timeSlots.test.tsx`.
- [x] Run `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build`.
