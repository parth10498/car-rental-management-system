# Plan: RoyalDrive Rentals Flutter Mobile App (Connected to Existing Laravel Backend)

## Objective & Scope
Create a complete, production-ready **Flutter mobile app** inside `mobile/` that acts as a native mobile frontend for **RoyalDrive Rentals**, connecting directly to the existing Laravel REST API (`/api/v1/*`) with zero breaking backend changes. Applies the **Google Stitch "Editorial Luxury"** theme (`#FBF9F5` warm sand, `#6E2517` terracotta-sienna, `#7C5730` brushed bronze, `#004541` forest-teal, `#DBC1BC` hairline borders).

## Key Features Included
- **Configurable API Endpoint (`--dart-define=API_BASE_URL=...`)**: Defaults to `http://10.0.2.2:8000` on Android emulator and `http://localhost:8000` on iOS Simulator / desktop / web; automatically resolves `/storage/...` image URLs against the API origin.
- **Home Discovery**: Editorial hero, WhatsApp Concierge launch (`wa.me`), active **Coupons & Offers** strip, multi-select category filter chips (0-vehicle categories excluded), and featured vehicle cards.
- **Fleet Catalog**: Search by make/model, multi-select categories, occasion & minimum seats filters, date-range availability filter, pull-to-refresh, and live `3h`/`6h`/`12h`/`24h` slot pricing on cards.
- **Vehicle Detail & Live Quote**: Uncropped `BoxFit.contain` swipeable gallery with ambient backdrop, vehicle specs, amenities, mandatory driver policy & assigned driver details, time-slot package selector, overnight-safe pickup time & reserved window display, **Promo / Coupon Code** apply/remove, and server-computed INR quote (Subtotal, Coupon Discount, dynamic GST %, Total).
- **Booking Request Form**: Pre-filled parameters, Indian mobile (`+91`) validation, pickup address & optional Google Maps link, **KYC document upload** via `image_picker` (Driving License required for self-drive cars; Aadhaar optional), idempotent `POST /api/v1/bookings` with `Idempotency-Key`, and confirmation handoff screen with WhatsApp concierge button.
- **Contact & Concierge**: Dynamic business address/phone/WhatsApp from `/api/v1/site-settings`, direct call & WhatsApp actions, and working enquiry submission (`POST /api/v1/enquiries`).

## Impacted / Created Paths
- `mobile/` *(new Flutter project created with `flutter create`)*
- `mobile/pubspec.yaml` — dependencies: `http`, `intl`, `url_launcher`, `image_picker`, `uuid`.
- `mobile/lib/core/` — `config.dart`, `theme.dart`, `format.dart`.
- `mobile/lib/models/models.dart` — strongly typed API models.
- `mobile/lib/services/api_client.dart` — Laravel `/api/v1` REST & multipart client.
- `mobile/lib/widgets/` — `fleet_image.dart`, `fleet_vehicle_card.dart`.
- `mobile/lib/screens/` — `main_shell.dart`, `home_screen.dart`, `fleet_screen.dart`, `car_detail_screen.dart`, `booking_screen.dart`, `booking_success_screen.dart`, `contact_screen.dart`.
- `mobile/lib/main.dart` — app entry point wired with `RoyalDriveTheme`.
- `mobile/test/app_test.dart` — unit & widget tests covering formatting, overnight slot window math, model parsing, and `FleetVehicleCard` slot pricing updates.

## Phased Checklist

### Phase 1: Plan & Environment Verification
- [x] Verify Flutter SDK (`3.47.5` stable / Dart `3.13.4`) and workspace layout.
- [x] Create this phased plan (`plans/flutter-mobile-app-plan.md`).

### Phase 2: Scaffold Flutter Project & Dependencies
- [x] Run `flutter create --org com.royaldrive --project-name royaldrive_mobile mobile`.
- [x] Configure `mobile/pubspec.yaml` with `http`, `intl`, `url_launcher`, `image_picker`, and `uuid`, then run `flutter pub get`.

### Phase 3: Core Theme, Models & API Client
- [x] Create `lib/core/config.dart`, `lib/core/theme.dart`, and `lib/core/format.dart`.
- [x] Create `lib/models/models.dart` matching Laravel `/api/v1` JSON contracts.
- [x] Create `lib/services/api_client.dart` covering settings, categories, occasions, time slots, coupons, cars, availability, quotes, multipart bookings, and enquiries.

### Phase 4: Reusable Widgets & Screens
- [x] Create `lib/widgets/fleet_image.dart` and `lib/widgets/fleet_vehicle_card.dart`.
- [x] Create `lib/screens/main_shell.dart`, `home_screen.dart`, and `fleet_screen.dart`.
- [x] Create `lib/screens/car_detail_screen.dart`, `booking_screen.dart`, `booking_success_screen.dart`, and `contact_screen.dart`.
- [x] Wire `lib/main.dart` with Material 3 Editorial Luxury theme.

### Phase 5: Tests & Verification
- [x] Write `mobile/test/app_test.dart` (format helpers, slot window overnight math, model parsing, `FleetVehicleCard` interactive slot price update).
- [x] Run `flutter analyze` and `flutter test` inside `mobile/`.
- [x] Mark all checklist items `[x]` and deliver the final report with run instructions.
