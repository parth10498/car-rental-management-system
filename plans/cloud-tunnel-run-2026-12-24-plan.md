# Plan: Run Project on Cloudflare Tunnel

**Created Date**: 2026-12-24  
**Status**: Live  
**Plan File**: `plans/cloud-tunnel-run-2026-12-24-plan.md`

---

## 1. Objective & Scope
Bring the full Car Booking & Rental Management System online behind a live Cloudflare Quick Tunnel (`cloudflared`) HTTPS URL:
- MySQL 8.4 database (`localhost:3306`)
- Laravel API server (`http://localhost:8000`) and queue worker
- Vite production preview server (`http://localhost:5174`, proxying `/api`, `/sanctum`, and `/storage` to Laravel)
- Cloudflare Quick Tunnel (`cloudflared`) forwarding to `http://localhost:5174`

## 2. Architecture & Impacted Files
- **Same-origin reverse proxy architecture**: `cloudflared` → Vite preview (`localhost:5174`) → Laravel API (`localhost:8000`) → MySQL (`localhost:3306`).
- **Source code changes**: None expected (proxy, CORS, Sanctum, and `allowedHosts: true` are already configured).
- **Plan file created**: `plans/cloud-tunnel-run-2026-12-24-plan.md`.

## 3. Phased Checklist

### Phase 1: Service Check & Database Verification
- [x] Check active listeners on ports `3306`, `8000`, and `5174` and any existing `cloudflared` processes.
- [x] Locate `cloudflared` executable and check whether `frontend/dist` is present and up to date.
- [x] Start MySQL 8.4 if not running and verify connectivity (`SELECT 1`).

### Phase 2: Application & Tunnel Daemons
- [x] Start Laravel API (`php artisan serve --host=localhost --port=8000`) if not already listening. (Already running: PID 11728 / 18292)
- [x] Start Laravel queue worker (`php artisan queue:work --tries=3`) if not already running. (Already running: PID 5624)
- [x] Start Vite preview server (`npm run preview -- --host localhost --port 5174 --strictPort`) if not already listening.
- [x] Start `cloudflared tunnel --url http://localhost:5174 --edge-ip-version 4 --protocol http2 --no-autoupdate` and capture the public `*.trycloudflare.com` HTTPS URL. (`https://gzip-theatre-mazda-alexandria.trycloudflare.com`)

### Phase 3: Live Verification
- [x] Verify local endpoints (`http://localhost:8000/api/...` and `http://localhost:5174`) respond properly. (All HTTP 200)
- [x] Verify public tunnel URL DNS resolution and HTTP response over HTTPS (frontend HTML + API endpoint). (`104.16.231.132`, `104.16.230.132`; `/`, `/api/v1/cars`, and `/api/v1/site-settings` all HTTP 200)
- [x] Update this plan file to mark all items complete and report the live HTTPS URL to the user.

---

### Post-Restart Recovery (2026-12-25)
- [x] Check ports `3306`, `8000`, `5173`, `5174` and running processes after server restart (all stopped).
- [x] Start MySQL 8.4 (`mysqld.exe`) and verify `SELECT 1`. (Auto-started by host: PID 19844; `SELECT 1 -> ok`)
- [x] Start Laravel API (`php artisan serve --host=localhost --port=8000`). (Auto-started by host: PID 17644)
- [x] Start Laravel queue worker (`php artisan queue:work --tries=3`). (Auto-started by host: PID 19596)
- [x] Start Vite preview server (`npm run preview -- --host localhost --port 5174 --strictPort`). (Auto-started by host: PID 19648)
- [x] Start `cloudflared tunnel --url http://localhost:5174 --edge-ip-version 4 --protocol http2 --no-autoupdate` and verify new live HTTPS URL. (`https://bargain-wine-apnic-faced.trycloudflare.com` — DNS `104.16.231.132` / `104.16.230.132`; `/`, `/api/v1/cars`, and `/api/v1/site-settings` all HTTP 200)

## 4. Verification & Testing Criteria
- Ports `3306`, `8000`, and `5174` are listening and healthy.
- MySQL responds to `SELECT 1`.
- Cloudflare tunnel reports a registered connection and an active `https://<slug>.trycloudflare.com` URL.
- Both frontend `/` and proxied API `/api/cars` (or public fleet endpoint) return HTTP 200 through the public HTTPS URL.
