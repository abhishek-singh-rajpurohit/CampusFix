# CampusFix Database Schema (`supabase/migrations/001_initial_schema.sql`)

CampusFix uses **Supabase PostgreSQL** with UUID primary keys, foreign key constraints, check constraints, performance indexes, trigram similarity functions, and Row Level Security (RLS).

## Tables

| Table | Purpose | Key Constraints & Indexes |
|---|---|---|
| `institutions` | Campus metadata and center coordinates | UUID PK |
| `departments` | Maintenance departments (`Electrical`, `Plumbing`, `IT`, etc.) | FK `institution_id` |
| `categories` | Bilingual issue categories (`name_en`, `name_hi`) | FK `department_id` |
| `locations` | Campus buildings with lat/lng coordinates | FK `institution_id`, index on `institution_id` |
| `profiles` | Public-safe display names, preferred language | PK/FK `auth.users(id)` (no email stored publicly) |
| `user_roles` | Authoritative RBAC (`student`, `staff`, `admin`) | PK `user_id`, check constraint on `role` |
| `issues` | Core infrastructure complaints (`CF-YYYY-NNNN`) | Unique `reference_number`, status/priority checks, GIN `pg_trgm` index on `title` |
| `issue_images` | Report & resolution photo paths in Storage | `image_type in ('report','resolution')` |
| `issue_votes` | Peer support ("I'm affected too") | Composite PK `(issue_id, user_id)` prevents duplicate votes |
| `comments` | Issue discussion & updates | Moderation flag `is_moderated` |
| `issue_assignments` | Staff assignment records | FKs to `issues` & `profiles` |
| `issue_history` | Chronological audit trail of status transitions | Indexed by `(issue_id, created_at)` |
| `notifications` | In-app notifications for assignments & verification | Indexed by `(user_id, is_read, created_at)` |
| `feedback` | Post-resolution reporter rating (1–5) & comment | Unique `(issue_id, user_id)` |
| `contact_submissions` | Contact & feedback form submissions | Admin-only `SELECT`, open `INSERT` |

## Security & Triggers

- `public.handle_new_user()` trigger runs on `auth.users` insert: creates `profiles` and **always assigns `role = 'student'`** in `user_roles`.
- `public.current_user_role()` `SECURITY DEFINER` helper supports non-recursive RLS checks.
- `public.find_similar_issues(p_title, p_category_id, p_location_id)` uses `pg_trgm` similarity + building/category matching for duplicate detection.
- Storage bucket `issue-evidence` is private (`public = false`) with 5 MB file limit and MIME restriction (`image/jpeg`, `image/png`, `image/webp`), accessed via signed URLs.
