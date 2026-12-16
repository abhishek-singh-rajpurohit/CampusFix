# CampusFix — Report. Track. Resolve.

**Theme:** Smart Campus Applications (*AI Battle Competition*)  
**Category:** Campus Infrastructure and Issue Resolution Platform

CampusFix is a full-stack, bilingual (**English & हिंदी**), accessible campus maintenance and infrastructure issue resolution platform built with **Next.js (App Router, TypeScript)**, **Tailwind CSS**, **Supabase (PostgreSQL, Auth, Storage, RLS)**, **Leaflet + OpenStreetMap/Nominatim**, and **Recharts**.

---

## Key Capabilities

- **Complete Issue Lifecycle:** Submit with compressed photo evidence (`CF-YYYY-NNNN`) → Duplicate detection (`pg_trgm`) → Peer support (`I'm affected too`) → Admin triage & department/staff assignment → Maintenance repair & completion evidence → Reporter verification or reopen → Closed & analytics updated.
- **Full Bilingual Support (`EN | हिंदी`):** Prominent navbar language switcher backed by `src/messages/en.json` and `src/messages/hi.json` with Devanagari typography (`Noto Sans Devanagari`).
- **Accessibility for Indian Users (WCAG 2.2 AA target):** `A-` / `A` / `A+` font scaling, Light / Dark / High-Contrast themes, semantic headings (`H1–H3`), keyboard navigation, visible focus rings, screen-reader labels, and **Low-Data Mode** (suppresses animations, defaults maps to list view, loads images on demand).
- **Role-Based Access Control:** `student`, `staff`, and `admin` roles enforced via `public.user_roles`, PostgreSQL Row Level Security (RLS), and Next.js route/API guards. Public signup creates `student` accounts only.
- **External Mapping & Geocoding:** Dynamic Leaflet map with OpenStreetMap tiles and Nominatim / LocationIQ / MapTiler geocoding (`/api/geocode`), plus graceful fallback to campus building coordinates.
- **Analytics & Transparency:** Recharts visualizations with date-range filters, accessible data tables, and a transparent **Campus Health Score (0–100)**.

---

## Documentation

- [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md) — Architecture & phased development plan
- [SETUP.md](./SETUP.md) — Local environment, Supabase migrations, seed script, and API setup
- [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) — Normalized PostgreSQL schema, indexes, functions, and RLS summary
- [COMPETITION_CHECKLIST.md](./COMPETITION_CHECKLIST.md) — Verification against all 10 competition PDF parameters
- [DEMO_GUIDE.md](./DEMO_GUIDE.md) — Step-by-step live walkthrough for competition judges

---

## Quick Start

```bash
npm install
cp .env.example .env.local
# Fill NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY
# Apply supabase/migrations/001_initial_schema.sql and supabase/seed.sql in Supabase SQL Editor
npm run seed:dev
npm run dev
```

## Scripts

- `npm run dev` — Start development server
- `npm run build` — Production build
- `npm run start` — Start production server
- `npm run typecheck` — TypeScript strict check
- `npm run lint` — ESLint check
- `npm run test` — Vitest unit tests
- `npm run test:e2e` — Playwright + axe-core browser tests
- `npm run seed:dev` — Populate demo users & 36 sample issues (development only)
