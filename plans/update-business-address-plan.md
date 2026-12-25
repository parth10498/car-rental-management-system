# Plan: Update Business Address to Valod, Gujarat

**Created Date**: 2026-12-16  
**Status**: Completed  
**Plan File**: `plans/update-business-address-plan.md`

---

## 1. Overview & Objective
Update the business address displayed under **Curated Luxury & Occasion Vehicles** (footer, contact page, and site settings) from `14 Dumas Road, Piplod, Surat, Gujarat 395007` to `Valod, Gujarat`.

## 2. Impacted Files & Data
- `backend/database/seeders/SettingsSeeder.php` — updated default `business_address` value to `Valod, Gujarat`.
- `frontend/src/pages/public/ContactPage.tsx` — updated fallback address string to `Valod, Gujarat`.
- Live MySQL `car_booking.settings` table — updated `business_address` setting row.

## 3. Phased Checklist
### Phase 1: Code & Seeder Update
- [x] Update `SettingsSeeder.php` default `business_address` to `Valod, Gujarat`.
- [x] Update `ContactPage.tsx` fallback `business_address` to `Valod, Gujarat`.

### Phase 2: Database Update & Frontend Rebuild
- [x] Update `business_address` in the live `car_booking` MySQL `settings` table.
- [x] Rebuild `frontend/dist` (`npm run build`) so `vite preview` serves the updated fallback.

### Phase 3: Verification
- [x] Verify `/api/v1/site-settings` (`200`) and the live site footer display `Valod, Gujarat`.
