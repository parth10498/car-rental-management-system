# Plan: Restart Stack & Cloudflare Tunnel (Post-Restart)

**Created Date**: 2026-12-25  
**Status**: Live  
**Plan File**: `plans/cloud-tunnel-restart-2026-12-25-plan.md`

---

## 1. Objective & Scope
Restart the stopped stack after the server restart and bring the project back online via a live Cloudflare Quick Tunnel HTTPS URL:
- MySQL 8.4 (`localhost:3306`)
- Laravel API (`http://localhost:8000`) and queue worker
- Vite preview server (`http://localhost:5174`)
- Cloudflare Quick Tunnel (`cloudflared`)

## 2. Impacted Files
- No source code changes required.
- Plan file created: `plans/cloud-tunnel-restart-2026-12-25-plan.md`.

## 3. Phased Checklist

### Phase 1: Service Discovery & Database Startup
- [x] Verify ports `3306`, `8000`, `5173`, and `5174` are free and no lingering `mysqld`/`php`/`cloudflared` processes exist.
- [x] Locate `mysqld.exe` and its configuration (`my.ini`). (`C:\laragon\bin\mysql\mysql-8.4.3-winx64\bin\mysqld.exe`)
- [x] Start MySQL and verify connectivity (`SELECT 1`). (Already auto-started: PID `19844`, `SELECT 1 -> ok`)

### Phase 2: Application & Tunnel Daemons
- [x] Start Laravel API (`php artisan serve --host=localhost --port=8000`). (Already auto-started: PID `17644`)
- [x] Start Laravel queue worker (`php artisan queue:work --tries=3`). (Already auto-started: PID `19596`)
- [x] Start Vite preview server (`npm run preview -- --host localhost --port 5174 --strictPort`). (`task-59`)
- [x] Start `cloudflared tunnel --url http://localhost:5174 --edge-ip-version 4 --protocol http2 --no-autoupdate` and capture the new `*.trycloudflare.com` URL. (`https://bargain-wine-apnic-faced.trycloudflare.com`)

### Phase 3: Live Verification
- [x] Verify local endpoints (`/api/v1/cars`, `/`, `/api/v1/site-settings`) return HTTP 200.
- [x] Verify public HTTPS tunnel URL resolves on `1.1.1.1` and serves `/`, `/api/v1/cars`, and `/api/v1/site-settings` with HTTP 200. (`104.16.230.132`, `104.16.231.132`; `/`, `/api/v1/cars`, `/api/v1/site-settings` all HTTP 200)
- [x] Mark all items complete and notify the user of the new public HTTPS URL.
