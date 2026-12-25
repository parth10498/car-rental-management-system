# Plan: Car Booking & Rental Management System

**Created Date**: 2026-12-16  
**Status**: Completed (Base Scope Implemented & Verified Locally)  
**Plan File**: `plans/car-booking-implementation-plan.md`  
**Specification**: [Car_Booking_Implementation.md](../Car_Booking_Implementation.md)

---

## 1. Overview & Objective
Build a production-ready, single-business Car Booking & Rental Management System for weddings, engagements, birthdays, corporate events, and special occasions.
- **Backend**: Laravel (PHP 8.4) JSON API (`/api/v1`) backed by MySQL 8.4, Laravel Sanctum (cookie-based SPA auth), Spatie Laravel Permission, queued notifications/mail, and strict transactional concurrency control (`lockForUpdate()` + `car_reserved_dates` unique index).
- **Frontend**: React + TypeScript + Vite + Tailwind CSS + React Router + TanStack Query + Axios + React Hook Form + Zod + FullCalendar. Owns all Public and Admin UIs, responsive from 360px upward.
- **Standards**:
  - Dedicated `FormRequest` in `app/Http/Requests/` for every API endpoint accepting input (no raw `Request` validation or `$request->all()` in controllers).
  - Server-side authorization via Policies & Spatie permissions.
  - Decimal/integer-safe INR money calculations (`bcmath`/decimal(12,2)), `Asia/Kolkata` business-local date validation, UTC audit timestamps.
  - Verified with PHPUnit (including MySQL transaction/concurrency tests), Vitest, and Playwright E2E tests.

---

## 2. Technical Architecture & Impacted Files
- **Workspace Layout**:
  - `backend/` — Laravel 13 REST API (`/api/v1`), migrations, seeders, services, FormRequests, policies, resources, tests
  - `frontend/` — React + TypeScript + Vite SPA (public website + admin portal)
  - `docs/openapi.yaml` — OpenAPI 3.1 specification
  - `README.md` — Setup, architecture, testing, and deployment runbook
  - `IMPLEMENTATION_STATUS.md` — Phase-by-phase verification status & evidence log

---

## 3. Phased Implementation Checklist

### Phase 1: Foundation (Setup, Schema, Auth & Permissions)
- [x] Task 1.1: Initialize `.gitignore`, `IMPLEMENTATION_STATUS.md`, and `backend/` Laravel project with Sanctum & Spatie Permission; configure MySQL databases (`car_booking` and `car_booking_test`), `.env`, `.env.example`, CORS, stateful Sanctum domains, and Pint config.
- [x] Task 1.2: Initialize `frontend/` React + TypeScript + Vite + Tailwind CSS + core dependencies (React Router, TanStack Query, Axios, React Hook Form, Zod, FullCalendar, Lucide Icons, Vitest, Testing Library, Playwright) and `.env.example`.
- [x] Task 1.3: Create PHP Enums (`BookingStatus`, `CarStatus`, `TransmissionType`, `FuelType`, `EnquiryStatus`) and all database migrations (`categories`, `occasions`, `cars`, `car_images`, `car_occasion`, `amenities`, `amenity_car`, `car_rates`, `bookings`, `booking_status_histories`, `availability_blocks`, `car_reserved_dates`, `enquiries`, `settings`, `audit_logs`, Spatie permission/session/queue tables) with required indexes and constraints.
- [x] Task 1.4: Create Eloquent Models, relationships, scopes, casts, Factories, and Seeders (roles/permissions, CLI/env-driven admin user, settings, categories, occasions, amenities, realistic sample fleet with GD JPEG images, rates, and sample bookings/enquiries).
- [x] Task 1.5: Implement API response envelope/exception handling (`/api/v1`, standard `{data, message}` & error codes 401/403/404/409/422/429/500), Sanctum auth endpoints (`/auth/login`, `/auth/logout`, `/auth/me`), admin profile/password endpoints, dedicated FormRequests, and Policies.
- [x] Task 1.6: Build Frontend app shell, Axios API client (CSRF `/sanctum/csrf-cookie`, 401/419 handling), auth context/query hooks, route guards (`AdminGuard`), public & admin layouts, toast notifications, and `/admin/login`.
- [x] Task 1.7: Verify Phase 1 (ran migrations & seeders on MySQL, ran auth/permission PHPUnit tests, ran frontend typecheck/build).

### Phase 2: Fleet Management & Public Website
- [x] Task 2.1: Implement Backend Categories, Occasions, Amenities, Cars, Rates, and Image upload/reorder/delete APIs (`Admin\*Controller`, `FleetService`, dedicated FormRequests, Policies, API Resources, MIME/size/thumbnail processing via GD, post-commit file cleanup).
- [x] Task 2.2: Implement Backend Public Fleet, Categories, Occasions, Site Settings, and Enquiries APIs with rate limiting, search/filtering/sorting, and dedicated FormRequests.
- [x] Task 2.3: Build Public React pages: `/` (Home with hero date search, featured fleet, occasions, booking steps, WhatsApp/contact CTA), `/cars` (URL-synced filters, debounced search, pagination), `/cars/:slug` (gallery, specs, amenities, pricing, availability calendar, booking CTA), `/about`, `/contact`, `/privacy`, `/terms`, and 404 page (responsive >= 360px, accessible, SEO metadata).
- [x] Task 2.4: Build Admin Fleet UI: `/admin/cars`, `/admin/cars/new`, `/admin/cars/:id/edit` (details, rates, occasions, amenities, primary image upload/delete), `/admin/categories`, `/admin/occasions`, and `/admin/enquiries`.
- [x] Task 2.5: Verify Phase 2 (PHPUnit feature tests for fleet/media/public listing/policies, Vitest component tests, frontend build/lint).

### Phase 3: Booking Engine & Concurrency Safety
- [x] Task 3.1: Implement `AvailabilityService` & `PricingService` (inclusive dates, `Asia/Kolkata` business date bounds, max rental days, occasion rate override, decimal precision via `bcmath`).
- [x] Task 3.2: Implement `BookingService` with idempotent guest booking creation (`Idempotency-Key` + `request_hash` conflict detection, quote-changed 409 check, cryptographically random reference `CB-...`) and transactional status transitions (`confirm`, `reject`, `cancel`, `complete`) using `lockForUpdate()`, `car_reserved_dates` per-day inserts, deadlock retry, status history, and audit logging.
- [x] Task 3.3: Implement Public endpoints (`GET /cars/{slug}/availability`, `POST /cars/{slug}/quote`, `POST /bookings`) and Admin booking endpoints (`GET /admin/bookings`, `GET /admin/bookings/{id}`, `POST /admin/bookings/{id}/confirm|reject|cancel|complete`) with dedicated FormRequests and Policies.
- [x] Task 3.4: Build Frontend `/book/:slug` (date range picker checking unavailable dates, occasion selector, live server quote + quote-changed conflict recovery, normalized phone validation, consent checkbox, idempotency key per form submission) and `/booking/success` (reference & pending instructions without sensitive URL params).
- [x] Task 3.5: Write & run unit tests, feature tests, and MySQL multi-connection/parallel concurrency tests (double-confirm race, block-vs-confirm race, adjacent dates, cancel release, quote change, idempotency).

### Phase 4: Administration, Calendar, Blocks, Reports & Settings
- [x] Task 4.1: Implement Backend Calendar (`GET /admin/calendar`), Availability Blocks (`GET/POST /admin/blocks`, `DELETE /admin/blocks/{id}` with transactional locking & conflict checks), Customers (`GET /admin/customers`), Dashboard (`GET /admin/dashboard`), Reports & CSV Export (`GET /admin/reports`, `GET /admin/reports/export` with formula-injection sanitization), and Settings (`GET/PATCH /admin/settings`), all with dedicated FormRequests and Policies.
- [x] Task 4.2: Build Admin Booking Management UI (`/admin/bookings` with filters + CSV export, `/admin/bookings/:id` with snapshot, history, confirm/reject/cancel/complete dialogs).
- [x] Task 4.3: Build Admin Calendar & Blocks UI (`/admin/calendar` with FullCalendar v7 month/week views, car filter, exclusive end-date mapping `+1 day`, distinct pending vs confirmed vs block styling; `/admin/blocks`).
- [x] Task 4.4: Build Admin Dashboard (`/admin`), Customers (`/admin/customers`), Reports (`/admin/reports`), Settings (`/admin/settings`), and Profile (`/admin/profile`).
- [x] Task 4.5: Verify Phase 4 (PHPUnit tests for calendar, blocks, reports, CSV formula safety, settings, and authorization).

### Phase 5: Notifications, Quality Assurance, Docs & Release Readiness
- [x] Task 5.1: Implement Laravel Mailables & Queued Jobs (`BookingStatusMail`, `SendBookingNotificationJob`) dispatched `afterCommit()`, plus failed-job resilience tests and WhatsApp click-to-chat URL builder.
- [x] Task 5.2: Run security, accessibility, performance, and Playwright end-to-end tests covering full guest booking, admin confirmation, calendar rendering, and mobile 360px responsiveness.
- [x] Task 5.3: Author `docs/openapi.yaml`, comprehensive `README.md` (prerequisites, local setup, queue worker, deployment runbook, admin handover guide), and finalize `IMPLEMENTATION_STATUS.md`.
- [x] Task 5.4: Final local verification pass (backend PHPUnit suite on MySQL, Laravel Pint, frontend Vitest + typecheck + lint + production build, Playwright E2E suite). Staging/production deployment awaits client environment & approval.

---

## 4. Notes & Trade-offs
- **Local Toolchain**: Verified on PHP 8.4.21, Composer 2.9.4, MySQL 8.4.3, Node v22.18.0, npm 10.9.3.
- **FullCalendar v7**: Used `@fullcalendar/react` v7.1.5 subpath plugins (`@fullcalendar/react/daygrid`, `@fullcalendar/react/interaction`, skeleton/classic theme CSS).
- **Staging/Production**: Production deployment (`migrate --force`, TLS, SMTP credentials, client branding confirmation) intentionally awaits explicit client sign-off per spec.
