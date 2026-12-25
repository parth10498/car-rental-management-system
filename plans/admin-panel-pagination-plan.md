# Plan: Unified Admin Panel Pagination (Server & Client Tables)

**Created Date**: 2026-12-24  
**Status**: Completed  
**Plan File**: `plans/admin-panel-pagination-plan.md`

---

## 1. Objective & Scope
Ensure every table across the Admin Panel has a consistent, visible, interactive pagination bar with **page numbers**, **Prev/Next navigation**, **Showing X–Y of Z**, and a **Rows per page (`5 / 10 / 15 / 25 / 50`)** selector.

## 2. Architecture & Impacted Files
- **Shared Pagination Components & Hook**:
  - `frontend/src/components/PaginationControls.tsx` — Add `alwaysShow` option, page number buttons (with compact ellipsis for many pages), and optional `onPerPageChange` / `perPageOptions` selector (`5, 10, 15, 25, 50`).
  - `frontend/src/hooks/useClientPagination.ts` — Shared pagination hook producing `{ pagedItems, meta, page, perPage, setPage, setPerPage }` for array-backed admin tables so there is zero duplicated slicing/clamping logic.
- **Server-Paginated Admin Pages (`per_page` + `page` wired to API)**:
  - `frontend/src/pages/admin/AdminCarsPage.tsx`
  - `frontend/src/pages/admin/AdminBookingsPage.tsx`
  - `frontend/src/pages/admin/AdminCustomersPage.tsx`
  - `frontend/src/pages/admin/AdminBlocksPage.tsx`
  - `frontend/src/pages/admin/AdminEnquiriesPage.tsx`
- **Client-Paginated Admin Pages (`useClientPagination` + `PaginationControls`)**:
  - `frontend/src/pages/admin/AdminDriversPage.tsx`
  - `frontend/src/pages/admin/AdminCategoriesPage.tsx`
  - `frontend/src/pages/admin/AdminOccasionsPage.tsx`
  - `frontend/src/pages/admin/AdminTimeSlotsPage.tsx`
- **Tests**:
  - `frontend/src/test/pagination.test.tsx` — Test `PaginationControls` page numbers, Prev/Next, and per-page changes, plus `AdminDriversPage` / `useClientPagination` paging behavior.

## 3. Phased Checklist
### Phase 1: Shared Pagination Bar & Client Pagination Hook
- [x] Upgrade `PaginationControls.tsx` with numbered page buttons, `alwaysShow`, and `Rows per page` selector.
- [x] Create `useClientPagination.ts` hook cleanly clamping out-of-range pages when rows are deleted/filtered.

### Phase 2: Wire Server-Paginated & Client-Paginated Admin Pages
- [x] Wire `perPage` & `alwaysShow` on `AdminCarsPage`, `AdminBookingsPage`, `AdminCustomersPage`, `AdminBlocksPage`, and `AdminEnquiriesPage`.
- [x] Add `useClientPagination` + `PaginationControls` to `AdminDriversPage`, `AdminCategoriesPage`, `AdminOccasionsPage`, and `AdminTimeSlotsPage`.

### Phase 3: Tests & Verification
- [x] Add `frontend/src/test/pagination.test.tsx`.
- [x] Run `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build`.
