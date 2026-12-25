# Plan: Apply Google Stitch "Editorial Luxury" Design System to React App

## Objective & Scope
Implement the approved Google Stitch design system (`projects/16861522537433816581` — `DESIGN.md`: **RoyalDrive Rentals — Editorial Luxury**) across the public React frontend (`frontend/`), translating Stitch tokens into Tailwind v4 `@theme` variables and refining the public shell, reusable vehicle/filter cards, and flagship pages (`HomePage`, `CarsPage`, `CarDetailPage`, `BookCarPage`, `BookingSuccessPage`) while preserving 100% of existing API integrations, business logic, accessibility attributes, and automated tests.

> **Constraint:** No new npm dependencies, no Stitch project modifications, and zero broken external image dependencies (keep live vehicle photos from API + crisp warm editorial hero backdrop + existing `lucide-react` icons).

---

## Design Token Mapping (from Stitch `DESIGN.md`)
- **Canvas & Surfaces**:
  - `--color-rd-bg` / `--color-rd-surface`: `#FBF9F5` (warm sand canvas)
  - `--color-rd-surface-low`: `#F5F3EF`
  - `--color-rd-surface-mid`: `#EFEEEA`
  - `--color-rd-surface-high`: `#EAE8E4`
  - `--color-rd-card`: `#FFFFFF`
- **Brand & Accent**:
  - `--color-rd-primary`: `#6E2517` (spiced terracotta-sienna)
  - `--color-rd-primary-hover`: `#8C3B2B`
  - `--color-rd-secondary`: `#7C5730` (brushed bronze)
  - `--color-rd-accent`: `#A67C52`
  - `--color-rd-tertiary`: `#004541` (deep forest-teal for verified driver & WhatsApp concierge)
  - `--color-rd-tertiary-hover`: `#005F59`
- **Ink & Borders**:
  - `--color-rd-ink`: `#1B1C1A`
  - `--color-rd-muted`: `#55423F`
  - `--color-rd-outline`: `#88726E`
  - `--color-rd-border`: `#DBC1BC`
- **Dark Hero / Footer Surface**:
  - `--color-rd-dark`: `#131412`
  - `--color-rd-dark-surface`: `#1B1C1A`
  - `--color-rd-dark-accent`: `#EEBD8E`
- **Typography**:
  - Display/Headlines: `Playfair Display` (`--font-display`)
  - Body & UI Controls: `Instrument Sans` (`--font-sans`)
  - Tabular INR Pricing, GST & Time Windows: `Source Code Pro` (`--font-mono`, `tabular-nums`)

---

## Impacted Files
- `frontend/index.html` — load Google Fonts (`Playfair Display`, `Instrument Sans`, `Source Code Pro`) and set warm-sand body styling.
- `frontend/src/styles/index.css` — register Stitch `@theme` tokens, base typography, focus ring (`#6E2517`), subtle ambient elevation utilities (`.rd-hero-shadow`, `.rd-sticky-shadow`), and FullCalendar variable harmony.
- `frontend/src/layouts/PublicLayout.tsx` — editorial sticky header with terracotta brand mark, serif wordmark, hairline border, forest-teal WhatsApp pill, terracotta `Browse Fleet` CTA, and warm dark editorial footer.
- `frontend/src/components/CarCard.tsx` — warm hairline card framing, `Playfair Display` vehicle titles, forest-teal verified driver highlight, tabular `Source Code Pro` INR pricing, pill-style `3h`/`6h`/`12h`/`24h` time-slot buttons, and refined hover motion.
- `frontend/src/components/CategoryFilterBar.tsx` — warm editorial pill styling (`#6E2517` active state, `#DBC1BC` hairline idle state) and clean mobile multi-select dropdown using Stitch surface layering.
- `frontend/src/pages/public/HomePage.tsx` — editorial dark-to-bronze hero band, floating elevated availability search bar overlapping the hero bottom edge (`-mt-10`), refined curated fleet grid, 3-step concierge section, and CTA footer band.
- `frontend/src/pages/public/CarsPage.tsx` — refined header, filter sidebar/panel with hairline borders and warm sand surfaces, and updated empty/results styling.
- `frontend/src/pages/public/CarDetailPage.tsx` — split editorial showcase, gallery thumbnails, chauffeur profile highlight, tabular time-slot pricing, reserved window badge, and sticky terracotta booking summary.
- `frontend/src/pages/public/BookCarPage.tsx` — warm editorial booking form card, terracotta submit CTA, forest-teal KYC/driver notices, and crisp `Source Code Pro` itemized GST breakdown.
- `frontend/src/pages/public/BookingSuccessPage.tsx` — refined editorial confirmation card with tabular booking reference, WhatsApp concierge handoff button, and clear next-step timeline.

---

## Phased Checklist

### Phase 1: Fetch Stitch Artifacts & Plan
- [x] Fetch `DESIGN.md` and the 3 generated screens from Stitch project `projects/16861522537433816581` without modifying the Stitch project.
- [x] Create this phased implementation plan (`plans/stitch-ui-redesign-plan.md`).

### Phase 2: Theme Tokens, Fonts & Layout Shell
- [x] Update `frontend/index.html` with `Playfair Display`, `Instrument Sans`, and `Source Code Pro` fonts and warm sand body class.
- [x] Update `frontend/src/styles/index.css` with Stitch `@theme` color/font tokens, hairline borders, and warm ambient shadow utilities.
- [x] Restyle `frontend/src/layouts/PublicLayout.tsx` (sticky header, mobile menu, WhatsApp concierge pill, editorial footer).

### Phase 3: Core Reusable Components
- [x] Restyle `frontend/src/components/CarCard.tsx` with Stitch editorial card tokens, forest-teal driver badge, tabular mono INR pricing, and pill slot chips.
- [x] Restyle `frontend/src/components/CategoryFilterBar.tsx` with warm terracotta/sand active & idle states for desktop pills and mobile multi-select dropdown.

### Phase 4: Flagship Public Pages
- [x] Restyle `frontend/src/pages/public/HomePage.tsx` (hero, overlapping availability bar, curated fleet, 3-step concierge protocol).
- [x] Restyle `frontend/src/pages/public/CarsPage.tsx` (catalog header, filters panel, results bar).
- [x] Restyle `frontend/src/pages/public/CarDetailPage.tsx` (split showcase, gallery, specs, chauffeur card, sticky quote card).
- [x] Restyle `frontend/src/pages/public/BookCarPage.tsx` (form surface, KYC upload dropzones, tabular GST summary card).
- [x] Restyle `frontend/src/pages/public/BookingSuccessPage.tsx` (editorial confirmation & WhatsApp concierge action).

### Phase 5: Verification
- [x] Run `npm run typecheck`, `npm run lint`, `npm test -- --run`, and `npm run build` in `frontend/`.
- [x] Confirm all checklist items are marked `[x]` and summarize the implemented design mapping and any intentional differences.
