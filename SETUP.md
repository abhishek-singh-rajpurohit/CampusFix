# CampusFix Setup & Deployment Guide

## 1. Prerequisites

- Node.js 20.9+ (tested on Node 24)
- npm 10+
- A Supabase project (PostgreSQL + Auth + Storage)

## 2. Environment Variables

Copy `.env.example` to `.env.local` and configure:

| Variable | Required | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes (for Auth/DB) | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes (for Auth/DB) | Public Supabase anonymous key |
| `SUPABASE_SERVICE_ROLE_KEY` | Only for `npm run seed:dev` & admin notifications | Server-only privileged key (never expose to client) |
| `NEXT_PUBLIC_SITE_URL` | Yes | Base URL (`http://localhost:3000` locally) |
| `NEXT_PUBLIC_CAMPUS_NAME` | Optional | Display name of your campus |
| `NEXT_PUBLIC_CAMPUS_LAT` / `LNG` | Optional | Default campus center coordinates |
| `GEOCODING_API_PROVIDER` | Optional | `maptiler` \| `locationiq` \| `nominatim` (opt-in) \| `directory` (local DB only) |
| `GEOCODING_API_KEY` | Required for `maptiler` / `locationiq` | External geocoding API credential; when omitted, falls back to local building directory |
| `GEOCODING_USER_AGENT` | Required if using `nominatim` | App identifier sent in `User-Agent` header |
| `NEXT_PUBLIC_MAP_TILE_URL` | Optional | Map tile template URL (defaults to OpenStreetMap tiles) |
| `SEED_STUDENT_PASSWORD` / `SEED_STAFF_PASSWORD` / `SEED_ADMIN_PASSWORD` | Optional (`seed:dev` only) | Custom passwords for demo accounts; if omitted, `npm run seed:dev` generates one-time random passwords |
| `GEMINI_API_KEY` | Optional | Not required; rule-based classification works offline |

## 3. Supabase Database Migration & Storage

1. Open your Supabase project → **SQL Editor**.
2. Run `supabase/migrations/001_initial_schema.sql`.
3. Run incremental migration `supabase/migrations/002_institution_membership_verification.sql` to enable database-level institutional email domain verification and pending-member admin approval.
4. Run `supabase/seed.sql` to populate the default institution, 6 maintenance departments, 11 bilingual categories, and 8 campus buildings.
5. In **Authentication → URL Configuration**, add `http://localhost:3000/auth/callback` and `http://localhost:3000/reset-password` to Redirect URLs.

## 4. Development Seed Data (Optional Demo)

To populate 4 fictional demo accounts (Student A, Student B, Staff, Admin) and 36 sample issues across all 8 statuses with comments, votes, notifications, and history:

```bash
npm run seed:dev
```

Temporary credentials are written locally to Git-ignored `.seed-credentials.local.json` (never printed to stdout or committed).

## 5. Assigning Staff or Admin Roles Securely

Public registration always creates `student` accounts. To promote a verified staff member or administrator, run a privileged SQL update in the Supabase SQL Editor:

```sql
update public.user_roles
set role = 'admin' -- or 'staff'
where user_id = '<auth-user-uuid>';
```

## 6. Verification & Production Build

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

To deploy to **Vercel**: connect the GitHub repository, configure all environment variables in Vercel Project Settings, and deploy.
