# CampusFix — Implementation Plan

**Product:** CampusFix (*Report. Track. Resolve.*)  
**Theme:** Smart Campus Applications (AI Battle Competition)  
**Stack:** Next.js (App Router, TypeScript strict), Tailwind CSS, Supabase (PostgreSQL + Auth + Storage + RLS), Recharts, Leaflet + OpenStreetMap/Nominatim, Lucide React, Motion, React Hook Form + Zod, Vitest, Playwright + axe-core.

---

## Architecture Overview

### Routing Structure (`src/app/`)
- `(public)/` — Landing (`/`), About (`/about`), Explore Issues (`/explore`), Issue Details (`/issues/[id]`), Campus Map (`/map`), Analytics (`/analytics`), Help & FAQ (`/help`), Contact (`/contact`), Privacy (`/privacy`)
- `(auth)/` — Login (`/login`), Register (`/register`), Forgot Password (`/forgot-password`), Reset Password (`/reset-password`)
- `(student)/` — Student Dashboard (`/dashboard`), Report Issue (`/report`), My Reports (`/my-reports`), Notifications (`/notifications`), Profile & Settings (`/settings`)
- `admin/` — Admin Dashboard (`/admin`)
- `staff/` — Maintenance Staff Dashboard (`/staff`)
- `api/` — Route handlers for issue mutations, duplicate checks, votes, comments, admin/staff operations, geocoding proxy/fallback, health, contact, and CSV export
- `not-found.tsx` — Custom 404 page

### Core Subsystems
1. **i18n (`src/messages/en.json`, `src/messages/hi.json`, `src/features/i18n/`)**
   - Cookie + React context translation provider (`en` default, `hi` हिंदी) persisting across reloads and SSR.
   - Full Devanagari support via `Noto_Sans_Devanagari`, `Plus_Jakarta_Sans`, and `Inter` loaded through `next/font/google`.
2. **Accessibility & Low-Data Mode (`src/features/accessibility/`)**
   - Persisted preferences: font scale (`sm` / `base` / `lg` via `A-` / `A` / `A+`), theme (`light` / `dark` / `high-contrast`), and `lowDataMode`.
   - WCAG 2.2 AA compliance: semantic landmarks, `H1 > H2 > H3` hierarchy, skip link, visible focus rings, ARIA labels, `prefers-reduced-motion` support, touch targets ≥ 44px.
   - Low-Data Mode disables heavy animations, defaults map pages to list view, suppresses automatic image fetching, and loads images on demand.
3. **Database & Security (`supabase/migrations/`, `src/lib/supabase/`)**
   - Normalized PostgreSQL schema with UUID PKs, foreign keys, check constraints, unique vote constraints (`issue_votes(issue_id, user_id)`), trigram/text similarity indexes for duplicate detection, and `issue_history` audit trail.
   - Strict Row Level Security (RLS) across all tables and private Storage bucket policies (`issue-evidence`).
   - Role model (`student`, `staff`, `admin`) enforced in `user_roles` via DB policies and server-side guards; public signup assigns `student` only.
4. **External Mapping & Geocoding (`src/lib/maps/`)**
   - Dynamic Leaflet + OpenStreetMap tile map (with configurable campus center via `NEXT_PUBLIC_CAMPUS_LAT` / `NEXT_PUBLIC_CAMPUS_LNG`) and Nominatim geocoding API via server route with rate-limit handling, attribution, manual campus building fallback, and privacy protection (never exposing student personal coordinates).

---

## Phased Execution Plan

1. **Phase 1 — Foundation:** Initialize Git, `.gitignore`, `.env.example`, Next.js + TypeScript + Tailwind v4, design tokens (Emerald `#047857`, surfaces, dark & high-contrast tokens), core UI primitives, i18n dictionary + switcher, accessibility controls + low-data mode.
2. **Phase 2 — Visual Experience:** Custom CampusFix SVG logo/favicon, sticky navbar + mobile bottom nav, high-craft Landing Page (Hero with interactive map + room preview, Live Impact, How It Works, Recent Issues, Transparency, Accessibility, Final CTA, Footer), Auth screens, Dashboard shell, static informational pages (`/about`, `/help`, `/privacy`, `/contact`, `404`).
3. **Phase 3 — Backend:** Supabase SSR/browser clients, complete SQL migration (`001_initial_schema.sql`), RLS policies, Storage bucket policies, Auth flows (signup, login, logout, forgot/reset password, role guards), and `supabase/seed.sql` (8 buildings, 6 departments, 10 categories, 36 realistic sample issues, comments, votes, history).
4. **Phase 4 — Core Product:** 5-step guided Report Issue workflow (Describe → Location + Map → Client-compressed Image Upload ≤ 3 → Duplicate Detection → Review & Submit with unique `CF-YYYY-NNNN` reference), Explore Issues (search, multi-filter, sort, grid/list, pagination, single-vote), Issue Detail (gallery, before/after comparison, timeline, comments, resolution verification/reopen), My Reports, Notifications, Profile & Settings.
5. **Phase 5 — Administration & Analytics:** Admin Dashboard (KPIs, review/approve/reject with reason, assign dept/staff, priority, due date, duplicate merge, comment moderation, manage buildings/categories, CSV export), Staff Dashboard (assigned queue, start work, progress notes, upload resolution evidence, request verification), Analytics Page (Recharts with date-range filters + accessible data tables).
6. **Phase 6 — Innovation:** PostgreSQL similarity duplicate detection with explanations, Community Impact ("I'm affected too"), Verified Resolution workflow, transparent Campus Health Score (0–100 with formula & insufficient-data handling), rule-based Smart Issue Classification (+ optional gated AI enhancement), Low-Data Mode end-to-end.
7. **Phase 7 — Quality Assurance:** TypeScript, ESLint, production build, Vitest unit/integration tests, Playwright + axe-core E2E checks across desktop & mobile widths (320px–1920px), performance & accessibility audit.
8. **Phase 8 — Documentation:** Complete `README.md`, `DATABASE_SCHEMA.md`, `SETUP.md`, `COMPETITION_CHECKLIST.md`, and `DEMO_GUIDE.md`, with clean milestone Git commits throughout.
