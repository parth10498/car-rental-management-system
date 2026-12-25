# Plan: Launch Project on Cloudflare Tunnel

**Created Date**: 2026-12-23  
**Status**: Live  
**Plan File**: `plans/cloud-tunnel-launch-plan.md`

---

## 1. Overview & Objective
Bring MySQL 8.4, the Laravel API, the queue worker, the Vite production preview server, and a Cloudflare Quick Tunnel (`cloudflared`) back online so the application is reachable via a live HTTPS URL.

## 2. Impacted Files
- No source code changes required.

## 3. Phased Checklist
### Phase 1: Service Check & Database Startup
- [x] Check ports `3306`, `8000`, and `5174`.
- [x] Verify MySQL 8.4 connectivity (`SELECT 1`).

### Phase 2: Application & Tunnel Daemons
- [x] Start Laravel API (`php artisan serve --host=localhost --port=8000`) and queue worker (`php artisan queue:work --tries=3`).
- [x] Start Vite preview server (`npm run preview -- --host localhost --port 5174 --strictPort`).
- [x] Start `cloudflared tunnel --url http://localhost:5174 --edge-ip-version 4 --protocol http2 --no-autoupdate` (`https://millennium-peripheral-stock-arthur.trycloudflare.com`).

### Phase 3: Live Verification
- [x] Verified DNS resolution on `1.1.1.1` (`104.16.230.132`, `104.16.231.132`) and end-to-end Playwright smoke test (`6/6` fleet images loaded and `Valod, Gujarat` displayed in the footer).
