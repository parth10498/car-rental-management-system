# Plan: Restart Local Stack & Public Cloud Tunnel Preview

**Created Date**: 2026-12-22  
**Status**: Live  
**Plan File**: `plans/cloud-preview-restart-plan.md`

---

## 1. Overview & Objective
Restart the local database, Laravel API, queue worker, Vite production preview server, and Cloudflare Quick Tunnel (`cloudflared`) after the host restart so external reviewers can access the application via a public HTTPS URL.

## 2. Impacted Files
- No source code changes required (same-origin Vite proxy + Sanctum configuration already in place).

## 3. Phased Checklist
### Phase 1: Service Check & Database Startup
- [x] Check active listeners on ports `3306`, `8000`, and `5174`.
- [x] Start MySQL 8.4 (`mysqld.exe`) and confirm connectivity (`SELECT 1`).

### Phase 2: Application & Tunnel Daemons
- [x] Start Laravel API (`php artisan serve --host=localhost --port=8000`) and queue worker (`php artisan queue:work --tries=3`).
- [x] Start Vite preview server (`npm run preview -- --host localhost --port 5174 --strictPort`).
- [x] Start `cloudflared tunnel --url http://localhost:5174 --no-autoupdate` (`https://there-stream-nine-acknowledged.trycloudflare.com`).

### Phase 3: Live Verification
- [x] Verify the live public HTTPS URL renders the fleet (`6/6` images loaded) and updated `Valod, Gujarat` address via headless Playwright.
