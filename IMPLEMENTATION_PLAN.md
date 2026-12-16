# CampusFix — Implementation Plan (Refined)

**Product:** CampusFix (*Report. Track. Resolve.*)  
**Theme:** Smart Campus Applications (AI Battle Competition)  
**Stack:** Next.js (App Router, TypeScript strict), Tailwind CSS, Supabase (PostgreSQL + Auth + Storage + Realtime + RLS), Recharts, Leaflet + Configurable Geocoding Provider (MapTiler / LocationIQ / Directory), Lucide React, Motion, React Hook Form + Zod, Vitest, Playwright + axe-core.

---

## Priority Order

- **P0 — Mandatory:** Supabase Auth & institution-scoped RBAC, PostgreSQL integration & RLS, Complete issue resolution lifecycle (including Verified Resolution), Multilingual (`en`/`hi`) support, WCAG 2.2 AA Accessibility + Low-Data Mode, Responsive design (`320px–1920px`), External live geocoding/mapping API + campus directory fallback, Working navigation, Git version control.
- **P1 — Competition Differentiators:** Startup-grade visual design system & editorial landing page, Interactive campus map with marker clustering & autocomplete, Supabase Realtime synchronization across concurrent sessions, PostgreSQL `pg_trgm` duplicate detection, Verified Resolution & before-and-after comparison, Explainable Campus Health Score (`0–100`) with gauge & trends.
- **P2 — Optional Enhancements:** Rule-based (+ optional AI) issue classification, Advanced analytics date filtering, CSV export & metadata management.

---

## Architectural Refinements

1. **Visual Design System (`src/styles/tokens.css`, `src/app/globals.css`):**
   - Emerald (`#047857`) & forest (`#052E26`) identity with warm off-white surfaces (`#FAF9F6`), crisp borders, subtle shadows, and explicit spacing, radius, and motion tokens (`150ms` / `240ms`).
   - Asymmetrical editorial landing hero, interactive campus map preview with animated resolution timeline, and custom SVG illustrations for the 3-step workflow.
2. **Core Issue Lifecycle & Verified Resolution (Phases 4–5):**
   - Mandatory acceptance path: `Student submits → Admin reviews & assigns staff → Staff starts work & uploads resolution evidence → Student receives verification request → Student confirms (Resolved) or reopens → Analytics & Campus Health Score update automatically`.
3. **Real-Time Synchronization (`src/hooks/useCampusRealtime.ts`):**
   - Supabase Realtime channels (`postgres_changes`) for `issues`, `issue_assignments`, `issue_history`, `comments`, and `notifications`, with connection status indicator (`Live` / `Reconnecting` / `Offline`), graceful fallback, and authorization-scoped filtering.
4. **Configurable Map & Geocoding Architecture (`src/lib/maps/geocoding.ts`, `src/components/maps/CampusLeafletMap.tsx`):**
   - Configurable `GeocodingProvider` interface prioritizing **MapTiler** or **LocationIQ** when configured (`GEOCODING_API_PROVIDER`, `GEOCODING_API_KEY`), with database-driven campus building/landmark autocomplete and graceful fallback when external geocoding is unavailable.
   - Interactive marker clustering, building-based filtering, preview popups, accessible list alternative, and provider attribution.
5. **Privacy & Institution-Scoped Authorization (`src/proxy.ts`, `supabase/migrations/001_initial_schema.sql`, `002_institution_membership_verification.sql`, `src/lib/permissions/institution.ts`):**
   - Public visitors see only `/`, `/about`, `/help`, `/contact`, `/privacy`, `/analytics` (aggregated non-sensitive statistics), and clearly labeled illustrative previews.
   - Real campus issue details, photos, comments, and precise building coordinates require authenticated & verified institution membership (`membership_status = 'verified'` / approved institutional domain; unverified signups route to `/pending-verification` until approved via `/admin`).
   - Staff access is restricted to their assigned tickets; public signup grants `student` role only.
6. **Secure Development Demo Environment (`scripts/seed-dev.mjs`, `supabase/seed.sql`):**
   - Isolated fictional institution, 8 buildings, 6 departments, 36 realistic sample issues across all 8 statuses, notifications, comments, votes, history, and demo PNG evidence illustrations in private Storage.
   - Zero embedded passwords in committed code and zero passwords printed to stdout; temporary credentials are stored locally in Git-ignored `.seed-credentials.local.json`.
7. **Campus Health Score (`src/components/analytics/CampusHealthScoreCard.tsx`):**
   - Transparent formula (`40% Resolution Rate + 30% On-Time + 20% Satisfaction + 10% First-Time Fix`), animated SVG gauge, per-metric breakdown, historical trend chart, date-range selector, and `Insufficient data` handling.
8. **Engineering Resilience:**
   - User-scoped unsent report draft persistence (`campusfix_draft_<userId>`, cleared on logout/submit), online/offline network indicator, bounded retry helper (`fetchWithRetry`), React Error Boundaries (`src/app/error.tsx`), accessible loading skeletons, empty states, and double-submit locks.

---

## Phased Delivery & QA Discipline

After each phase: run `npm run typecheck`, `npm run lint`, relevant unit/E2E tests, visually inspect rendered pages in Chromium, update `IMPLEMENTATION_PLAN.md` & `COMPETITION_CHECKLIST.md`, and create meaningful local Git commits. Never deploy publicly or push remotely without authorization.
