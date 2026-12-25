# Plan: Fit All Public Fleet Images Properly Regardless of Size or Aspect Ratio

## Objective & Scope
Ensure every fleet/vehicle image on the public website displays cleanly without cropping, stretching, or harsh letterboxing—whether the uploaded image is portrait, square, standard landscape, or ultra-wide—while keeping card and gallery heights uniform across all viewports.

## Architecture & Impacted Files
Create a reusable `FleetImage` component that frames every vehicle image inside its fixed container using:
- `object-contain` on the foreground `<img>` so 100% of the vehicle is always visible with natural proportions.
- A soft, low-opacity blurred ambient backdrop (`alt=""`, `aria-hidden="true"`) behind the foreground photo on a warm-sand surface (`bg-rd-surface-low`) so non-matching aspect ratios blend harmoniously instead of showing harsh empty bars.

### Impacted Files
- `frontend/src/components/FleetImage.tsx` *(new)* — reusable aspect-ratio-safe vehicle image component.
- `frontend/src/components/CarCard.tsx` — use `FleetImage` inside the `aspect-[16/10]` card frame.
- `frontend/src/pages/public/CarDetailPage.tsx` — use `FleetImage` for both the main gallery viewer (`aspect-[16/10]`) and thumbnail strip (`h-16 w-24`).
- `frontend/src/pages/public/BookCarPage.tsx` — use `FleetImage` for the booking summary thumbnail (`h-16 w-24`).
- `frontend/src/test/fleetImage.test.tsx` *(new)* — verify `FleetImage` renders a single accessible `img` with `object-contain` and an `aria-hidden` blurred ambient backdrop.

## Phased Checklist

### Phase 1: Plan
- [x] Locate every public fleet `<img>` tag (`CarCard.tsx`, `CarDetailPage.tsx`, `BookCarPage.tsx`).
- [x] Create this phased plan (`plans/public-fleet-image-fit-plan.md`).

### Phase 2: Implement Reusable FleetImage & Update Public Views
- [x] Create `frontend/src/components/FleetImage.tsx`.
- [x] Update `frontend/src/components/CarCard.tsx` to use `FleetImage`.
- [x] Update `frontend/src/pages/public/CarDetailPage.tsx` (main viewer + thumbnails) to use `FleetImage`.
- [x] Update `frontend/src/pages/public/BookCarPage.tsx` (summary thumbnail) to use `FleetImage`.

### Phase 3: Tests & Verification
- [x] Add `frontend/src/test/fleetImage.test.tsx`.
- [x] Run `npm run typecheck`, `npm run lint`, `npx vitest run src/test/fleetImage.test.tsx src/test/driverDisplay.test.tsx src/test/timeSlots.test.tsx`, and `npm run build` in `frontend/`.
- [x] Mark all checklist items `[x]` and summarize the update.
