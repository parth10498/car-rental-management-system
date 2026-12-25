# Car Booking & Rental Management System
## Full-stack implementation specification and AI coding agent master prompt

## 1. Objective and scope
Build a production-ready, single-business car rental website for weddings, engagements, birthdays, corporate events and other occasions. Customers browse cars, choose dates, see availability and submit booking requests. Administrators manage fleet, pricing, calendar and bookings. The base scope uses manual confirmation and no online payment. Do not build a marketplace or native mobile app. The React application owns all UI, including administration; Laravel serves JSON APIs only.

## 2. Instructions to implementation agent
- Implement working functionality, not static mockups, placeholder buttons or fake API responses.
- Inspect the existing repository before modifying it; preserve working code. If empty, initialize the structure below.
- Implement phases in order; run migrations, tests, lint and builds after each phase. Maintain a checklist in `IMPLEMENTATION_STATUS.md` with evidence and unresolved issues.
- Use mutually compatible stable dependency versions, lockfiles and documented prerequisites. Never commit secrets. Ask before destructive database operations or production deployment.
- Use reusable components, typed API contracts, Form Requests, policies, services and transactions. Do not duplicate business rules in controllers.
- Provide realistic seed data, API documentation, setup instructions and deployment instructions. Do not claim a feature is complete until verified.

## 3. Technology and repository
React + TypeScript + Vite, Tailwind CSS, React Router, TanStack Query, Axios, React Hook Form, Zod, FullCalendar; Laravel, PHP, MySQL 8+, Sanctum, Spatie Permission, Laravel Mail and queues. Use PHPUnit/Pest, Vitest and Playwright. Choose compatible versions at setup and document them.

```text
car-booking/
  frontend/src/
    app/ components/ layouts/ pages/ features/
    api/ hooks/ schemas/ types/ utils/ styles/
  backend/
    app/Http/Controllers/Api/V1/
    app/Http/Requests/ app/Http/Resources/
    app/Models/ app/Policies/ app/Services/
    app/Enums/ app/Jobs/ app/Notifications/
    database/migrations/ database/seeders/ database/factories/
    routes/api.php tests/Feature/ tests/Unit/
  docs/openapi.yaml
  README.md
  IMPLEMENTATION_STATUS.md
```

## 4. Roles and permissions
| Role | Permissions |
|---|---|
| Guest | Browse published cars, check availability, submit booking and contact requests |
| Admin | Manage cars, categories, occasions, pricing, bookings, blocked dates, customers, reports and site settings |
| Staff (optional) | View fleet/calendar and manage bookings only when explicitly granted permissions |

Customer accounts are optional; base booking is guest checkout. Admin registration is disabled publicly. Seed initial admin from environment variables or a secure CLI command. Use permissions such as `cars.manage`, `bookings.view`, `bookings.confirm`, `bookings.cancel`, `calendar.manage`, `reports.view`, `settings.manage`. Enforce policies server-side, not just hidden menu items.

## 5. Public React website
| Route | Functional requirements |
|---|---|
| `/` | Hero with date search, featured cars, occasion cards, booking steps, contact CTA |
| `/cars` | Paginated cards, search by name, filters for category, occasion, seats, price and date availability; sort price/name |
| `/cars/:slug` | Gallery, make/model, seats, transmission, description, amenities, pricing, date picker, availability, booking CTA |
| `/book/:slug` | Date range, occasion, pickup/drop-off details, customer name, phone, email, notes, server quote and consent |
| `/booking/success` | Booking reference, pending status, next steps; no sensitive data in URL |
| `/about` | Business profile and service information |
| `/contact` | Validated contact form, business phone, email, WhatsApp link |
| `/privacy`, `/terms` | Business-approved policies |
| `/admin/login` | Secure administrator sign-in |

All pages must be responsive from 360px upward, accessible via keyboard, use semantic HTML, labels, focus indicators and readable contrast. Include skeletons, empty/error states, retry, disabled submitting states, toast messages and 404 page. Do not show invented testimonials. Use optimized images, lazy loading and descriptive alt text. Use per-page metadata; document SPA SEO limitations and optionally prerender public pages.

## 6. Admin React application
| Route | Functional requirements |
|---|---|
| `/admin` | Counts of cars, pending/confirmed bookings, upcoming pickups, revenue estimate by date |
| `/admin/cars` | Search, pagination, add/edit/archive, publish/unpublish, featured toggle |
| `/admin/cars/new`, `/admin/cars/:id/edit` | Details, category, photos, amenities, rates, occasions, status |
| `/admin/categories` | CRUD, slug uniqueness, active status |
| `/admin/occasions` | CRUD and car associations |
| `/admin/bookings` | Filters by status, date, car and reference; pagination; export CSV |
| `/admin/bookings/:id` | Customer details, price snapshot, status history, confirm/reject/cancel/complete with reason |
| `/admin/calendar` | Month/week views, filter by car, confirmed bookings and blocks; pending requests visually distinct |
| `/admin/blocks` | Add/remove maintenance or unavailable date ranges; conflict validation |
| `/admin/customers` | Search booking contacts and history; restrict personal data |
| `/admin/reports` | Booking totals, status breakdown, utilization, confirmed booking value; date filter and CSV |
| `/admin/enquiries` | Contact enquiries, read/resolved state |
| `/admin/settings` | Business name, contact, WhatsApp, timezone, currency, booking limits and site content |
| `/admin/profile` | Update profile/password, logout |

Use a responsive sidebar, breadcrumbs, reusable data table, confirmation dialogs, validation summaries and permission-aware navigation. Destructive actions require confirmation. Archive cars with booking history rather than hard-delete.

## 7. Database design
Use bigint IDs, foreign keys, timestamps, UTC timestamps for audit fields, DATE columns for rental days, decimal money (12,2) or integer paise consistently. Use INR and Asia/Kolkata by default. Index foreign keys and common filters. Never use floating-point arithmetic for money.

| Table | Main columns and constraints |
|---|---|
| users | id, name, email unique, password, timestamps |
| categories | id, name, slug unique, description, is_active |
| occasions | id, name, slug unique, is_active |
| cars | id, category_id, name, slug unique, make, model, year nullable, seats, transmission, fuel_type, color, description, daily_rate, status, is_featured, archived_at nullable |
| car_images | id, car_id, path, alt_text, sort_order, is_primary |
| car_occasion | car_id, occasion_id, composite unique |
| amenities | id, name unique |
| amenity_car | amenity_id, car_id, composite unique |
| car_rates | id, car_id, occasion_id nullable, daily_rate; unique car/occasion for non-null occasion; default rate on cars |
| bookings | id, reference unique, car_id, occasion_id, customer_name, email, phone, start_date, end_date, pickup_address, dropoff_address nullable, notes nullable, status, daily_rate_snapshot, rental_days, subtotal, fees, discount, total, currency, confirmed_at nullable, idempotency_key unique, request_hash |
| booking_status_histories | id, booking_id, from_status nullable, to_status, changed_by nullable, reason nullable, created_at |
| availability_blocks | id, car_id, start_date, end_date, reason, created_by |
| car_reserved_dates | car_id, reserved_date, booking_id nullable, block_id nullable; unique(car_id,reserved_date); exactly one owner |
| enquiries | id, name, email, phone nullable, message, status |
| settings | key unique, value JSON |
| audit_logs | id, actor_id nullable, action, subject_type, subject_id, metadata JSON, created_at |

Include Spatie permission tables, sessions and queue tables as needed. Index bookings(car_id,status,start_date,end_date), bookings(status,start_date), blocks(car_id,start_date,end_date). Restrict deletion of referenced fleet and occasions. Store booking contact snapshots so historical bookings remain accurate. Do not store full sensitive request payloads in logs.

## 8. Booking rules and concurrency
- Rental dates are inclusive: Dec 20–22 = 3 days. Same-day rental = 1 day. No hourly bookings in base scope.
- Start date cannot precede current business-local date; end date must be on/after start. Default maximum 30 days, configurable.
- Pending requests do not reserve inventory. Explain clearly that submission is not confirmation. Multiple pending requests can overlap, but only one can be confirmed for any car/day.
- Confirmed and completed bookings retain their reserved dates. Cancelled bookings release dates. Maintenance blocks reserve dates. Unpublished or archived cars cannot receive new bookings.
- All operations affecting availability (confirmation, cancellation, block creation/removal, car status changes) must lock the same car row with `lockForUpdate()` inside a database transaction before modifying reservations. Re-read booking state inside transaction. Insert one reservation row per day; unique constraint provides a second line of defense. Roll back all changes on conflict; return HTTP 409. Retry bounded deadlocks.
- Public availability reads are informational; confirmation must recheck. Never rely on a frontend check to prevent double bookings.
- Use overlap rule `existing.start_date <= requested.end_date AND existing.end_date >= requested.start_date` for interval searches; reservation rows are authoritative for occupied dates.
- Pending booking submission validates availability and server-side pricing, saves immutable price snapshot, and returns reference. If another admin confirms after submission, later confirmation fails with conflict.
- Idempotency-Key required for submission: same key and same payload returns original response; same key with changed payload returns 409. Handle unique-key races safely.
- Do not silently change a confirmed booking's dates or price. Base scope cancels/rebooks; optional reschedule must atomically release/reacquire dates and record history.

### State transitions
```mermaid
stateDiagram-v2
  [*] --> pending
  pending --> confirmed
  pending --> rejected
  pending --> cancelled
  confirmed --> cancelled
  confirmed --> completed
```
Only permitted admin actions can change status. Completion requires rental end date to have passed or reached business-local end date according to documented policy. Terminal states cannot reopen. Require cancellation/rejection reason. Notify customer after transaction commits.

### Pricing
Occasion-specific daily rate overrides default car rate when configured. `days = inclusive date difference + 1`; subtotal = days × rate; total = subtotal + configured fees − discount (never negative). Base scope fees/discount default zero; no dynamic discounts. Server is authoritative. Display quote before submission; if rate changes, return a quote-changed conflict and request acceptance. Store snapshot; reports distinguish confirmed booking value from actual collected revenue (not tracked in base scope).

## 9. REST API contract
Prefix `/api/v1`. JSON response `{ "data": ..., "message": ... }`; paginated responses include `meta` and `links`. Errors use `{ "message": ..., "code": ..., "errors": { "field": ["message"] } }` where relevant. Status codes 200/201/204, 401, 403, 404, 409, 422, 429, 500. Never expose stack traces in production.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /cars | Published fleet; q, category, occasion, seats, min_price, max_price, start_date, end_date, sort, page |
| GET | /cars/{slug} | Public details |
| GET | /cars/{slug}/availability | start_date/end_date; unavailable dates only, no customer data |
| POST | /cars/{slug}/quote | Validate dates/occasion and calculate quote |
| GET | /categories | Active categories |
| GET | /occasions | Active occasions |
| POST | /bookings | Guest booking request, Idempotency-Key |
| POST | /enquiries | Contact form |
| GET | /site-settings | Public allowlisted settings |
| POST | /auth/login | Admin login |
| POST | /auth/logout | End session |
| GET | /auth/me | User and permissions |
| PUT | /admin/profile | Profile update |
| PUT | /admin/profile/password | Password change |
| GET | /admin/dashboard | Dashboard metrics |
| GET/POST | /admin/cars | List/create |
| GET/PATCH/DELETE | /admin/cars/{id} | Detail/update/archive |
| POST | /admin/cars/{id}/images | Multipart upload |
| PATCH/DELETE | /admin/cars/{id}/images/{image} | Reorder/primary/delete |
| GET/POST | /admin/categories, /admin/occasions, /admin/amenities | List/create |
| PATCH/DELETE | /admin/{resource}/{id} | Update/archive allowlisted resource |
| GET | /admin/bookings | Filtered list |
| GET | /admin/bookings/{id} | Detail/history |
| POST | /admin/bookings/{id}/confirm | Confirm transactionally |
| POST | /admin/bookings/{id}/reject | Reject with reason |
| POST | /admin/bookings/{id}/cancel | Cancel with reason |
| POST | /admin/bookings/{id}/complete | Complete |
| GET | /admin/calendar | Date range and car filter |
| GET/POST | /admin/blocks | List/create block |
| DELETE | /admin/blocks/{id} | Remove block |
| GET | /admin/customers | Booking contact aggregation |
| GET | /admin/reports | Date-filtered metrics |
| GET | /admin/reports/export | CSV export |
| GET/PATCH | /admin/settings | Read/update settings |
| GET | /admin/enquiries | List enquiries |
| PATCH | /admin/enquiries/{id} | Update status |

### Example booking request
```json
{"car_id":1,"occasion_id":2,"start_date":"2027-01-20","end_date":"2027-01-22","customer_name":"Demo Customer","email":"customer@example.com","phone":"9876543210","pickup_address":"Surat, Gujarat","dropoff_address":"Surat, Gujarat","notes":"Wedding event","accepted_total":"15000.00","accept_terms":true}
```
Response 201: `{"data":{"reference":"CB-EXAMPLE123","status":"pending","rental_days":3,"total":"15000.00","currency":"INR"},"message":"Booking request received; confirmation is pending."}`. Use cryptographically random references. Do not expose booking lookup by predictable ID publicly.

## 10. Backend architecture
- Models define relationships, casts and scoped queries; enums define statuses.
- Form Requests validate and authorize inputs; API Resources serialize only allowed fields.
- `AvailabilityService` calculates occupied dates and range checks; `PricingService` computes quotes; `BookingService` handles transactional state changes; `FleetService` manages cars/images; `ReportService` aggregates data.
- Controllers delegate to services. Policies enforce ownership/permissions; use explicit action endpoints instead of arbitrary status mass assignment.
- Dispatch email jobs after commit; failed notifications must not roll back a successful booking. Record failed jobs and support retries.
- Seed categories, occasions, sample cars and rates, sample booking scenarios; do not seed real customer data or fixed production passwords.

## 11. Frontend implementation details
Create public/admin layouts, route guards, API client with credentials, typed resources and query keys. Use TanStack Query for server state; invalidate fleet, calendar and booking queries after mutations. Keep form state local; use Zod for client feedback, Laravel for authoritative validation. Handle 401 by redirecting to login, 419 by refreshing CSRF and retrying safe requests, 403 by showing access denied, 409 by refreshing availability/quote, 422 by mapping field errors. Do not automatically retry non-idempotent mutations without a key. Debounce search, synchronize filters to URL, cancel stale availability requests. Disable unavailable dates and revalidate on date/car change. Admin calendar uses exclusive end dates for FullCalendar all-day events: add one day to inclusive database end. Never expose private booking details on public calendar.

## 12. Notifications and media
Send request-received, confirmed, rejected and cancelled emails with reference, car, dates and contact instructions. Send admin new-request notification. WhatsApp CTA uses configured business number and URL-encoded enquiry text; no paid automated WhatsApp API in base scope. Store uploads via Laravel Storage; allow JPEG/PNG/WebP only, verify MIME, max 5 MB/image and configurable count, generate safe random filenames, optimize thumbnails, enforce authorization, remove orphaned files after successful DB commit. No SVG or executable uploads. Use local public disk for development and configurable object storage in production.

## 13. Validation and security
Validate name 2–100 characters, email format/max 254, Indian phone normalized to +91 (configurable international support), address max 500, notes max 1000, dates and active occasion/car association. Require terms consent. Validate admin rate nonnegative, seats positive, unique slugs, supported statuses and image ownership. Sanitize CSV cells beginning with formula characters. Use ORM parameter binding, escaped React rendering, no unsafe HTML, CSRF protection, HTTPS, secure HttpOnly session cookies, explicit CORS origins, rate limits on login/booking/enquiry/availability, password hashing, session regeneration and audit trails. Use Sanctum first-party cookie authentication on same-site domains; configure stateful domains and CSRF cookie endpoint. Never store auth tokens in localStorage. Use least-privilege DB account, backups, log redaction and production debug=false. Limit date range and pagination size. Add spam honeypot or CAPTCHA if needed. Business must approve privacy/retention policy and contact consent.

## 14. Testing and acceptance criteria
| Test | Expected result |
|---|---|
| Browse/filter published cars | Correct paginated results; archived cars hidden |
| Same-day and multi-day quote | Correct inclusive day count and decimal total |
| Past/reversed/oversized date range | 422 validation error |
| Overlap on first/last day | Unavailable; confirmation 409 |
| Adjacent non-overlapping dates | Both bookings allowed |
| Two simultaneous confirmations | Exactly one succeeds; no duplicate reserved day |
| Block vs confirmation race | Exactly one succeeds for overlapping day |
| Cancel confirmed booking | Reservation rows released atomically |
| Reject pending request | No inventory change |
| Duplicate submission | Same reference; no duplicate booking |
| Changed quote | 409; customer must accept new price |
| Invalid status transition | Rejected without side effects |
| Unauthorized admin access | 401/403; no data leakage |
| Invalid image upload | Rejected; no orphan file |
| Notification failure | Booking persists; job can retry |
| Mobile booking journey | Fully usable at 360px |
| Calendar date rendering | Correct inclusive rental days |
| CSV export | Filtered, permission checked, formula-safe |

Run unit tests for pricing/date logic, feature tests for API/policies, MySQL integration tests for transactions and true parallel requests (not SQLite-only), frontend component tests and Playwright end-to-end flows. Verify build, lint, typecheck and accessibility. Include test commands and results in status file.

## 15. Implementation checklist
### Phase 1 — Foundation
- [ ] Initialize React and Laravel; configure MySQL, environments, lint and CI.
- [ ] Build migrations, enums, factories, seeders and API response conventions.
- [ ] Implement Sanctum, permissions, admin login and route guards.
### Phase 2 — Fleet and public website
- [ ] Implement categories, occasions, amenities, cars, rates and media CRUD.
- [ ] Build public homepage, listing, filters, gallery, detail, about/contact and policy pages.
- [ ] Implement admin fleet forms and image management.
### Phase 3 — Booking engine
- [ ] Implement pricing, availability, reservation uniqueness and transactions.
- [ ] Build quote and guest booking APIs with idempotency.
- [ ] Build date selection, quote review, booking form and success page.
- [ ] Verify concurrent confirmation and blocking on MySQL.
### Phase 4 — Administration
- [ ] Implement booking list/detail/actions/history and audit logs.
- [ ] Implement calendar, blocks, customers, enquiries, dashboard, reports and CSV.
- [ ] Implement settings and profile.
### Phase 5 — Quality and release
- [ ] Configure email queue and WhatsApp links.
- [ ] Complete security, accessibility, performance and regression tests.
- [ ] Generate OpenAPI docs, README, deployment runbook and admin handover.
- [ ] Build production assets; verify staging; obtain approval before production deployment.

## 16. Local setup and deployment
Prerequisites: supported PHP/Composer, Node/npm, MySQL and Git. Document exact versions in README. Create database and least-privilege user. Copy backend `.env.example` to `.env`, set DB credentials, APP_URL, FRONTEND_URL, Sanctum stateful domains, session domain, mail and queue settings. Run:
```bash
cd backend
composer install
php artisan key:generate
php artisan migrate --seed
php artisan storage:link
php artisan serve
# separate terminal
php artisan queue:work
```
```bash
cd frontend
npm ci
npm run dev
npm run build
```
Use `VITE_API_BASE_URL` and documented CSRF base URL; never place secrets in VITE variables. For local development use consistent localhost hostnames and configure CORS with credentials. Production: Nginx/Apache serves React dist with SPA fallback, proxies API/CSRF to Laravel public entrypoint or uses same-site API subdomain. Configure PHP-FPM, TLS, queue worker supervisor, scheduler cron if needed, storage permissions, log rotation and automated MySQL/media backups. Run `php artisan migrate --force` only after backup and approval; cache config/routes where supported. Smoke test login, booking, confirmation, calendar, email and restore procedure. Keep rollback release and DB migration recovery plan.

## 17. Optional modules — separate scope
Customer accounts and booking history; Razorpay payments with signed webhook verification, idempotent events, temporary inventory holds and refunds; automated WhatsApp API; PDF invoices; driver management; decoration packages; coupons; multi-car bookings; hourly rentals; native app. Do not implement these in base scope unless approved. Payment-enabled bookings require a revised reservation lifecycle and reconciliation tests.

## 18. Definition of done
Deliver source code for both apps, migrations/seeders, environment examples, OpenAPI specification, working responsive UI, verified booking concurrency, automated tests, deployment instructions, admin user guide and status checklist. No hardcoded secrets, unfinished controls or mock data in production. Confirm business branding, rates, policies, cancellation rules, hosting and mail credentials with client before launch. Base commercial reference: ₹45,000 development quotation; hosting/domain and optional modules separate. This document specifies implementation, not a claim that software has already been built.
