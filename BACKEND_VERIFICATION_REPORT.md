# CampusFix — Live Backend Verification Report

**Date:** 2026-12-16  
**Target Environment:** Hosted Supabase Project + Local Next.js 16.5.2 Production Server (`.env.local`)

> **Security Notice:** No Supabase URLs, keys, tokens, or demonstration passwords are recorded in this report.

---

## 1. Environment & Connectivity Summary

| Check | Status | Observed Details |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | **PASS** | Configured in `.env.local` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | **PASS** | Configured in `.env.local` |
| `SUPABASE_SERVICE_ROLE_KEY` | **FAIL (Missing)** | Empty in `.env.local`; required for `npm run seed:dev` (creating demo auth users, assigning `staff`/`admin` roles, seeding sample issues & Storage demo images) |
| `GEOCODING_API_KEY` | **PARTIAL** | `GEOCODING_API_PROVIDER=maptiler` is configured, while `GEOCODING_API_KEY` remains a placeholder; local campus building directory fallback works |
| PostgreSQL / PostgREST Connectivity | **PASS** | Public reads succeeded: `institutions` (1), `departments` (6), `categories` (11) |
| `get_public_campus_stats()` RPC | **PASS** | Returned `{"reported_count":0,"resolved_count":0,"avg_resolution_hours":null,"contributor_count":0}` |
| Supabase Realtime Connectivity | **PASS** | Channel `verify-live-rt` subscribed live (`SUBSCRIBED`) against hosted Supabase Realtime |
| Private Storage Bucket (`issue-evidence`) | **PARTIAL** | Bucket exists and returns 0 objects for `anon` (`files=0`); authenticated upload & signed URL verification pending seeded accounts |

---

## 2. Database Table & Row Level Security (RLS) Verification

### Public & Reference Tables (Anon Probe)
- `institutions`: **PASS** (`1` row readable)
- `departments`: **PASS** (`6` rows readable)
- `categories`: **PASS** (`11` rows readable)
- `locations`: **PASS (Restricted)** (`BLOCKED: permission denied for table locations` for `anon`)

### Private / Sensitive Tables (Anon Probe)
All 11 private/operational tables were tested via anonymous PostgREST `SELECT` and returned `permission denied`:
- `profiles`, `user_roles`, `issues`, `issue_images`, `issue_votes`, `comments`, `issue_assignments`, `issue_history`, `notifications`, `feedback`, `contact_submissions` → **PASS (Blocked for `anon`)**

### Expected Database Tables
- `001_initial_schema.sql` defines all 15 tables (`institutions`, `departments`, `categories`, `locations`, `profiles`, `user_roles`, `issues`, `issue_images`, `issue_votes`, `comments`, `issue_assignments`, `issue_history`, `notifications`, `feedback`, `contact_submissions`).
- `002_institution_membership_verification.sql` was created incrementally (preserving `001` untouched) to add `institutions.allowed_email_domains`, `user_roles.membership_status`, `notify_institution_admins()`, and admin verification policies. **Status:** Created locally; not yet applied in hosted Supabase SQL Editor.

---

## 3. Demonstration Data Status

- `npm run seed:dev`: **UNVERIFIED / BLOCKED** because `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` is empty.
- Existing record counts in hosted DB at verification time:
  - `institutions`: `1`
  - `departments`: `6`
  - `categories`: `11`
  - `issues`: `0` (verified via `get_public_campus_stats()`)
- Updates made to `scripts/seed-dev.mjs`:
  - Added `reopened` and `rejected` issue templates so all 8 lifecycle statuses are covered across 36 demo issues.
  - Added sample `notifications` for Student A, Staff, and Admin.
  - Removed password stdout logging; temporary credentials are saved only to Git-ignored `.seed-credentials.local.json`.

---

## 4. Authentication, Privacy & RBAC Verification

| Check | Status | Observed Details |
|---|---|---|
| Unauthenticated protected route guards | **PASS** | Playwright E2E verified `/dashboard`, `/report`, `/explore`, `/map`, `/admin`, `/staff` redirect guests to `/login` when `.env.local` is configured |
| Unauthenticated private API guards | **PASS** | `GET /api/issues` and `GET /api/admin/export` both returned HTTP `401` |
| Public landing feed privacy | **PASS** | Landing page hides real issue feed from public visitors and renders aggregated non-sensitive stats |
| Institutional membership verification | **PASS (Unit + Code)** | Implemented in `src/lib/permissions/institution.ts`, `src/lib/permissions/serverAuth.ts`, `src/proxy.ts`, `/pending-verification`, `/api/admin/members`, and `002_institution_membership_verification.sql` (unit-tested in `tests/unit/institution-membership.test.ts`; live DB approval requires applying `002`) |
| Live student signup / login / logout / password reset | **UNVERIFIED** | Deferred until `SUPABASE_SERVICE_ROLE_KEY` is configured so demo/test users can be seeded and managed cleanly without leaving unremovable test accounts |

---

## 5. End-to-End Complaint Lifecycle & Realtime Sync

| Workflow | Status | Notes |
|---|---|---|
| 3-Session Lifecycle (Student A → Student B → Admin → Staff → Student A Verification) | **UNVERIFIED** | Implemented in `tests/e2e/authenticated-lifecycle.spec.ts`; skipped automatically because `.seed-credentials.local.json` does not exist yet without `SUPABASE_SERVICE_ROLE_KEY` |
| Reopen workflow | **UNVERIFIED** | Backend validation & UI implemented (`POST /api/issues/[id]/verify`), unit-tested (`tests/unit/lifecycle.test.ts`), awaiting seeded live run |
| Realtime multi-session UI sync | **PARTIAL** | Hosted Supabase Realtime WebSocket subscription verified (`SUBSCRIBED`); live cross-browser propagation awaiting seeded demo accounts |
| Authenticated UI visual inspection (`/dashboard`, `/report`, `/explore`, `/issues/[id]`, `/map`, `/my-reports`, `/notifications`, `/settings`, `/admin`, `/staff`) | **UNVERIFIED** | Blocked from live authenticated preview until `SUPABASE_SERVICE_ROLE_KEY` is added and `npm run seed:dev` creates demo accounts (no auth bypasses used) |

---

## 6. Bugs Discovered & Fixed During Verification

1. **Private Storage Thumbnail URL Bug (`src/lib/supabase/queries.ts`):**
   - *Bug:* `mapIssueRow()` constructed `/storage/v1/object/public/issue-evidence/...` URLs for card thumbnails, which fails for the private (`public = false`) `issue-evidence` bucket.
   - *Fix:* Replaced public URLs with batch `supabase.storage.from("issue-evidence").createSignedUrls(...)` in `getIssuesList()`.
2. **Incomplete Demo Status Coverage & Stdout Password Logging (`scripts/seed-dev.mjs`):**
   - *Bug:* Sample issues omitted `reopened` and `rejected` statuses and `notifications`, and printed generated passwords to stdout.
   - *Fix:* Added `reopened`, `rejected`, and `notifications` records, and wrote temporary credentials exclusively to Git-ignored `.seed-credentials.local.json`.
3. **Public Registration Auto-Verification (`002_institution_membership_verification.sql`, `institution.ts`):**
   - *Bug:* `handle_new_user()` assigned any public email directly to the default institution without domain or admin verification.
   - *Fix:* Added incremental migration `002` + app-layer institutional domain verification (`ALLOWED_INSTITUTION_EMAIL_DOMAINS`, preserving `.campusfix.demo`), `/pending-verification` holding route, and `/api/admin/members` admin approval UI.
4. **Student-to-Admin Notification RLS Limitation (`src/app/api/issues/route.ts`):**
   - *Bug:* Without `SUPABASE_SERVICE_ROLE_KEY`, a student client cannot query `user_roles` to notify admins due to RLS.
   - *Fix:* Added `notify_institution_admins()` `SECURITY DEFINER` RPC in migration `002` with graceful fallback to `createAdminSupabaseClient()`.
5. **Playwright Port Collision (`playwright.config.ts`):**
   - *Bug:* `reuseExistingServer: true` on port `3000` collided with an external `next dev` process when `next build` updated `.next/` chunks.
   - *Fix:* Isolated Playwright E2E to dedicated port `3100` (`npx next start -p 3100`, `reuseExistingServer: false`).

---

## 7. Complete QA Pipeline Results (Executed After Final Code Changes)

- `npm run typecheck`: **PASS** (0 errors)
- `npm run lint`: **PASS** (0 errors; 1 React Hook Form `watch()` compiler warning in `src/components/auth/AuthForms.tsx`)
- `npm run test` (Vitest): **PASS** (4 files, 14/14 tests passed)
- `npm run build` (Next.js): **PASS** (36 routes compiled cleanly with `.env.local` loaded)
- `npm run test:e2e` (Playwright): **12 PASS, 1 SKIPPED** (`authenticated-lifecycle.spec.ts` skipped pending `npm run seed:dev`; all 12 public, responsive `320px–1920px`, EN/HI, WCAG 2.2 AA Light+Dark, privacy, and unauthenticated 401/redirect tests passed)

---

## 8. Required User Intervention Before Final Live Lifecycle Pass

1. **Add `SUPABASE_SERVICE_ROLE_KEY`** to `.env.local` (from Supabase Dashboard → Project Settings → API → `service_role` / Secret key).
2. **Apply incremental migration** [002_institution_membership_verification.sql](file:///c:/Users/ABHAY/Desktop/AI%20Battle/supabase/migrations/002_institution_membership_verification.sql) in the Supabase SQL Editor.
3. *(Optional)* Add a valid `GEOCODING_API_KEY` (MapTiler or LocationIQ) in `.env.local` if external geocoding beyond the 8-building campus directory is desired.
4. Run `npm run seed:dev` and then `npm run test:e2e` to execute the full 3-session authenticated lifecycle, Storage upload/signed-URL, Realtime sync, and Analytics recalculation tests live.
