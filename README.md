# Car Booking & Rental Management System

A full-stack single-business occasion car rental platform for weddings, engagements, birthdays, corporate events, and VIP transfers. Built with **React + TypeScript + Tailwind CSS** for all public and administrative interfaces and **Laravel + MySQL 8+ + Sanctum + Spatie Permission** as a pure JSON API (`/api/v1`).

---

## Verified Runtime Prerequisites
- **PHP**: 8.4+ (`bcmath`, `gd`, `fileinfo`, `pdo_mysql`, `mbstring`, `openssl`, `intl`) — tested on **PHP 8.4.21**
- **Composer**: 2.x — tested on **Composer 2.9.4**
- **MySQL**: 8.0+ / 8.4+ — tested on **MySQL 8.4.3**
- **Node.js & npm**: Node 20+ / npm 10+ — tested on **Node v22.18.0 / npm 10.9.3**

---

## Repository Layout
```text
backend/                  Laravel 13 JSON API (/api/v1)
  app/Enums/              BookingStatus, CarStatus, TransmissionType, FuelType, EnquiryStatus
  app/Http/Controllers/   Thin controllers delegating to Services
  app/Http/Requests/      Dedicated FormRequest class for every input-handling route
  app/Http/Resources/     Allowlisted public/admin JSON serializers
  app/Models/             Eloquent models, casts, scopes, relationships
  app/Policies/           Permission-enforced policies
  app/Services/           AvailabilityService, PricingService, BookingService, FleetService, ReportService, SettingsService, AuditLogService
  database/migrations/    Relational MySQL 8 schema with car_reserved_dates unique & CHECK constraints
  database/seeders/       Roles/permissions, settings, sample fleet (GD JPEG assets), sample bookings
  tests/                  Unit, Feature, and parallel MySQL concurrency tests
frontend/                 React + TypeScript + Vite + Tailwind v4 SPA
  src/api/                Axios client (CSRF + 401/419 handling), typed endpoints, TanStack queryKeys
  src/components/         Reusable UI, ConfirmDialog, CarCard, AdminGuard, Toasts
  src/layouts/            Responsive PublicLayout & AdminLayout
  src/pages/public/       Home, Cars, CarDetail, BookCar, BookingSuccess, About, Contact, Privacy, Terms, 404
  src/pages/admin/        Dashboard, Cars, CarForm, Categories, Occasions, Bookings, BookingDetail, Calendar, Blocks, Customers, Reports, Enquiries, Settings, Profile
  e2e/                    Playwright end-to-end tests (Desktop + 360px Mobile)
docs/openapi.yaml         OpenAPI 3.1 API specification
IMPLEMENTATION_STATUS.md  Phase checklist and verification log
```

---

## Local Development Setup

### 1. Create MySQL Databases
```sql
CREATE DATABASE car_booking CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE car_booking_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. Backend (`backend/`)
```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
# Edit .env with MySQL credentials, SANCTUM_STATEFUL_DOMAINS, and SEED_ADMIN_* values
php artisan migrate --seed
php artisan storage:link
php artisan serve
```

Run the queue worker in a separate terminal to dispatch confirmation/rejection/cancellation emails:
```bash
cd backend
php artisan queue:work --tries=3
```

To create or update an administrator interactively from CLI:
```bash
php artisan app:create-admin
```

### 3. Frontend (`frontend/`)
```bash
cd frontend
npm ci
cp .env.example .env
npm run dev
```

Open `http://localhost:5173`. (Keep hostnames consistent—use `localhost` for both frontend and backend so Sanctum session cookies work cleanly.)

---

## Automated Testing & Verification

### Backend (PHPUnit against MySQL `car_booking_test`)
```bash
cd backend
php artisan test
```
Includes:
- Unit tests (`PricingAndDateTest`): inclusive days, `bcmath` decimal totals, occasion overrides, date bounds, `+91` phone normalization, CSV formula sanitization.
- Feature tests (`AuthAndPermissionsTest`, `PublicCatalogAndEnquiryTest`, `FleetMediaTest`, `BookingLifecycleTest`): Sanctum auth, 401/403 policy guards, archived car hiding, MIME/SVG upload rejection, idempotency replay & payload mismatch 409, quote-changed 409, adjacent bookings, cancellation reservation release, completion end-date check, notification failure isolation.
- Parallel MySQL Concurrency tests (`MySqlConcurrencyTest`): spawns concurrent PHP child processes hitting MySQL 8.4 `lockForUpdate()` + `car_reserved_dates` unique index for simultaneous confirmations and block-vs-confirm races.

### Frontend (Typecheck, Lint, Vitest, Build, Playwright E2E)
```bash
cd frontend
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
```

---

## Architecture & Security Highlights
- **Concurrency & Double-Booking Prevention**: Pending requests never reserve inventory. Confirming a booking or creating an availability block acquires `SELECT ... FOR UPDATE` on the `cars` row inside a deadlock-retried DB transaction, re-checks `car_reserved_dates`, and inserts one row per inclusive date protected by `UNIQUE(car_id, reserved_date)`.
- **Idempotency**: `POST /api/v1/bookings` requires an `Idempotency-Key` header and hashes canonical payload fields (`request_hash`). Identical retries replay the original reference; mutated payloads with the same key return HTTP 409.
- **FormRequests & Policies**: Every input-handling endpoint validates through its own dedicated `FormRequest` in `app/Http/Requests/`, and every admin action enforces Spatie permissions server-side.
- **SPA SEO Limitations**: Because the public UI is a client-rendered React SPA, dynamic per-car `<title>` and `<meta name="description">` tags update at runtime; if search-engine bot indexing without JS execution is required later, add static prerendering or an SSR edge proxy for `/cars` and `/cars/:slug`.

---

## Production Deployment Runbook
1. **Least-Privilege DB User**: Create a dedicated MySQL user granted only `SELECT, INSERT, UPDATE, DELETE` (plus `CREATE, ALTER, INDEX, REFERENCES` only for migration execution if separated).
2. **Environment**: Set `APP_ENV=production`, `APP_DEBUG=false`, HTTPS `APP_URL` and `FRONTEND_URL`, secure cookies (`SESSION_SECURE_COOKIE=true`, `SESSION_HTTP_ONLY=true`), explicit `CORS_ALLOWED_ORIGINS`, and SMTP mail credentials.
3. **Web Server**:
   - Build `frontend/dist` (`npm run build`) and serve static assets via Nginx/Apache with SPA fallback (`try_files $uri /index.html`).
   - Reverse-proxy `/api`, `/sanctum`, and `/storage` to Laravel's `backend/public/index.php` via PHP-FPM on the same-site origin.
4. **Workers & Backups**:
   - Supervise `php artisan queue:work --sleep=3 --tries=3` via Supervisor/systemd; monitor `failed_jobs`.
   - Schedule automated daily `mysqldump` and `storage/app/public` media backups before any `php artisan migrate --force`.
5. **Post-Deploy Smoke Test**: Verify `/up`, public catalog, availability quote, guest booking creation, admin login, transactional booking confirmation, calendar rendering, email delivery, and backup restore.

---

## Admin Handover Guide
1. Sign in at `/admin/login` using the provisioned administrator credentials and immediately update your password under **Profile**.
2. Review **Settings** to confirm business name, contact phone, WhatsApp number, email, address, timezone (`Asia/Kolkata`), currency (`INR`), and policy text.
3. Manage vehicles under **Fleet** (set status to `published` when ready, upload JPEG/PNG/WebP photos, and configure occasion-specific rate overrides).
4. Review incoming **Bookings**:
   - **Confirm** locks the vehicle's dates and emails the customer.
   - **Reject** declines a pending request with a required reason without touching inventory.
   - **Cancel** releases reserved dates back to public availability immediately.
   - **Complete** finalizes a confirmed booking on or after its rental end date.
5. Use **Calendar** and **Blocked Dates** to block maintenance days before opening bookings, and **Reports** for utilization metrics and CSV exports.
