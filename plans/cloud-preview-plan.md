# Plan: Expose Project for Cloud Review via Public HTTPS Tunnel

**Created Date**: 2026-12-16  
**Status**: Live  
**Plan File**: `plans/cloud-preview-plan.md`

---

## 1. Overview & Objective
Make the running Car Booking & Rental Management System accessible from anywhere via a public HTTPS URL (`https://millions-holdings-verbal-courts.trycloudflare.com`) using `cloudflared`, so external reviewers can browse the fleet, submit bookings, and test the admin portal.

## 2. Technical Architecture & Impacted Files
- **Same-Origin Reverse Proxy**: Route frontend, `/api`, `/sanctum`, and `/storage` through a single HTTPS tunnel (`cloudflared` -> Vite Preview on `localhost:5174` -> Laravel API on `localhost:8000`).
- **Files Modified**:
  - `backend/app/Models/CarImage.php`
  - `backend/bootstrap/app.php`
  - `backend/config/cors.php`
  - `backend/.env`
  - `frontend/.env`
  - `frontend/vite.config.ts`

## 3. Phased Checklist

### Phase 1: Same-Origin & Proxy Configuration
- [x] Update `CarImage.php`, `bootstrap/app.php`, `config/cors.php`, and `backend/.env` for proxy/tunnel compatibility.
- [x] Update `frontend/.env` and `frontend/vite.config.ts` (`server` + `preview` proxy & `allowedHosts: true`).
- [x] Rebuild `frontend/dist` (`npm run build`) and verify `php artisan test` still passes (17 passed, 111 assertions).

### Phase 2: Restart Local Stack & Launch Cloud Tunnel
- [x] Restart Laravel API server (`localhost:8000`), queue worker, and Vite preview server (`localhost:5174`) with updated config.
- [x] Start `cloudflared tunnel --url http://localhost:5174` daemon (`https://millions-holdings-verbal-courts.trycloudflare.com`).

### Phase 3: Verify & Report
- [x] Confirm public tunnel URL renders fleet images (`6/6` images loaded) and Sanctum admin login (`Operations Overview`) works over HTTPS.
