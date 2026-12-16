-- CampusFix Initial PostgreSQL Schema, Indexes, Functions, Storage, and RLS
-- Target: Supabase PostgreSQL

create extension if not exists pgcrypto;
create extension if not exists pg_trgm with schema extensions;
set search_path = public, extensions;

-- 1. Institutions
create table if not exists public.institutions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text not null,
  latitude double precision not null,
  longitude double precision not null,
  created_at timestamptz not null default now()
);

-- 2. Departments
create table if not exists public.departments (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete cascade,
  name text not null,
  description text,
  created_at timestamptz not null default now()
);

-- 3. Categories
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name_en text not null,
  name_hi text not null,
  department_id uuid references public.departments(id) on delete set null,
  icon text not null default 'Wrench',
  created_at timestamptz not null default now()
);

-- 4. Campus Locations (Buildings)
create table if not exists public.locations (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete cascade,
  building_name text not null,
  building_code text,
  latitude double precision not null,
  longitude double precision not null,
  created_at timestamptz not null default now()
);

-- 5. Profiles (never stores email publicly)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  avatar_url text,
  institution_id uuid references public.institutions(id) on delete set null,
  department_id uuid references public.departments(id) on delete set null,
  preferred_language text not null default 'en' check (preferred_language in ('en', 'hi')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. User Roles (authoritative RBAC table; never writable by students)
create table if not exists public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'student' check (role in ('student', 'staff', 'admin')),
  institution_id uuid references public.institutions(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Reference number sequence
create sequence if not exists public.issue_ref_seq start 1001;

-- 7. Issues
create table if not exists public.issues (
  id uuid primary key default gen_random_uuid(),
  reference_number text unique not null,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  institution_id uuid not null references public.institutions(id) on delete cascade,
  title text not null check (char_length(title) >= 5 and char_length(title) <= 200),
  description text not null check (char_length(description) >= 15 and char_length(description) <= 4000),
  category_id uuid not null references public.categories(id),
  department_id uuid references public.departments(id) on delete set null,
  location_id uuid references public.locations(id) on delete set null,
  floor text,
  room_number text,
  landmark text,
  latitude double precision,
  longitude double precision,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'critical')),
  status text not null default 'submitted' check (
    status in (
      'submitted',
      'under_review',
      'assigned',
      'in_progress',
      'awaiting_verification',
      'resolved',
      'reopened',
      'rejected'
    )
  ),
  hide_reporter_identity boolean not null default false,
  duplicate_of_id uuid references public.issues(id) on delete set null,
  due_date timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz
);

-- 8. Issue Images
create table if not exists public.issue_images (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid not null references public.issues(id) on delete cascade,
  storage_path text not null,
  image_type text not null check (image_type in ('report', 'resolution')),
  uploaded_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- 9. Issue Votes (1 vote per authenticated user per issue)
create table if not exists public.issue_votes (
  issue_id uuid not null references public.issues(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (issue_id, user_id)
);

-- 10. Comments
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid not null references public.issues(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (char_length(content) >= 1 and char_length(content) <= 1500),
  is_moderated boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 11. Issue Assignments
create table if not exists public.issue_assignments (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid not null references public.issues(id) on delete cascade,
  assigned_to uuid not null references public.profiles(id) on delete cascade,
  assigned_by uuid not null references public.profiles(id) on delete cascade,
  assigned_at timestamptz not null default now()
);

-- 12. Issue Status Audit History
create table if not exists public.issue_history (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid not null references public.issues(id) on delete cascade,
  previous_status text,
  new_status text not null,
  changed_by uuid references public.profiles(id) on delete set null,
  note text,
  created_at timestamptz not null default now()
);

-- 13. Notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  issue_id uuid references public.issues(id) on delete cascade,
  message_key text not null,
  message_parameters jsonb not null default '{}'::jsonb,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- 14. Reporter Satisfaction Feedback
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid not null references public.issues(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now(),
  unique (issue_id, user_id)
);

-- 15. Contact Submissions
create table if not exists public.contact_submissions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  message text not null,
  created_at timestamptz not null default now()
);

-- Performance Indexes
create index if not exists idx_issues_status_created on public.issues (status, created_at desc);
create index if not exists idx_issues_institution on public.issues (institution_id);
create index if not exists idx_issues_category on public.issues (category_id);
create index if not exists idx_issues_location on public.issues (location_id);
create index if not exists idx_issues_reporter on public.issues (reporter_id);
create index if not exists idx_issues_title_trgm on public.issues using gin (title gin_trgm_ops);
create index if not exists idx_issue_history_issue on public.issue_history (issue_id, created_at asc);
create index if not exists idx_comments_issue on public.comments (issue_id, created_at asc);
create index if not exists idx_notifications_user_unread on public.notifications (user_id, is_read, created_at desc);
create index if not exists idx_assignments_staff on public.issue_assignments (assigned_to, assigned_at desc);

-- Triggers for reference number and updated_at
create or replace function public.set_issue_reference_and_timestamps()
returns trigger
language plpgsql
as $$
begin
  if new.reference_number is null or new.reference_number = '' then
    new.reference_number := 'CF-' || extract(year from now())::int::text || '-' || lpad(nextval('public.issue_ref_seq')::text, 4, '0');
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_issues_before_insert on public.issues;
create trigger trg_issues_before_insert
before insert on public.issues
for each row execute function public.set_issue_reference_and_timestamps();

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_issues_updated_at on public.issues;
create trigger trg_issues_updated_at
before update on public.issues
for each row execute function public.touch_updated_at();

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
before update on public.profiles
for each row execute function public.touch_updated_at();

-- Secure User Signup Trigger (ALWAYS assigns 'student' role)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  default_inst uuid;
begin
  select id into default_inst from public.institutions order by created_at asc limit 1;

  insert into public.profiles (id, full_name, institution_id, preferred_language)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1)),
    default_inst,
    'en'
  )
  on conflict (id) do nothing;

  insert into public.user_roles (user_id, role, institution_id)
  values (new.id, 'student', default_inst)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Helper functions for RLS (avoid recursive queries)
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.user_roles where user_id = auth.uid() limit 1;
$$;

create or replace function public.current_user_institution()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select institution_id from public.user_roles where user_id = auth.uid() limit 1;
$$;

-- Smart Duplicate Detection RPC using PostgreSQL pg_trgm similarity
create or replace function public.find_similar_issues(
  p_title text,
  p_category_id uuid default null,
  p_location_id uuid default null
)
returns table (
  id uuid,
  reference_number text,
  title text,
  status text,
  building_name text,
  vote_count bigint,
  similarity_score double precision,
  match_reason text
)
language sql
stable
security invoker
set search_path = public, extensions
as $$
  select
    i.id,
    i.reference_number,
    i.title,
    i.status,
    coalesce(l.building_name, 'Campus') as building_name,
    (select count(*) from public.issue_votes v where v.issue_id = i.id) as vote_count,
    similarity(lower(i.title), lower(coalesce(p_title, '')))::double precision as similarity_score,
    trim(both ' · ' from concat_ws(' · ',
      case when p_location_id is not null and i.location_id = p_location_id then 'Same building' end,
      case when p_category_id is not null and i.category_id = p_category_id then 'Same category' end,
      case when similarity(lower(i.title), lower(coalesce(p_title, ''))) >= 0.25 then 'Similar title' end
    )) as match_reason
  from public.issues i
  left join public.locations l on l.id = i.location_id
  where i.status not in ('resolved', 'rejected')
    and (
      similarity(lower(i.title), lower(coalesce(p_title, ''))) >= 0.2
      or (p_category_id is not null and i.category_id = p_category_id and p_location_id is not null and i.location_id = p_location_id)
    )
  order by similarity_score desc, i.created_at desc
  limit 5;
$$;

-- Public aggregated non-sensitive statistics RPC (for public landing & analytics without exposing individual issues)
create or replace function public.get_public_campus_stats()
returns table (
  reported_count bigint,
  resolved_count bigint,
  avg_resolution_hours double precision,
  contributor_count bigint
)
language sql
stable
security definer
set search_path = public
as $$
  select
    count(*)::bigint as reported_count,
    count(*) filter (where status = 'resolved')::bigint as resolved_count,
    round(
      avg(extract(epoch from (resolved_at - created_at)) / 3600.0)
      filter (where status = 'resolved' and resolved_at is not null)::numeric,
      1
    )::double precision as avg_resolution_hours,
    count(distinct reporter_id)::bigint as contributor_count
  from public.issues;
$$;

-- Enable Row Level Security across all tables
alter table public.institutions enable row level security;
alter table public.departments enable row level security;
alter table public.categories enable row level security;
alter table public.locations enable row level security;
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.issues enable row level security;
alter table public.issue_images enable row level security;
alter table public.issue_votes enable row level security;
alter table public.comments enable row level security;
alter table public.issue_assignments enable row level security;
alter table public.issue_history enable row level security;
alter table public.notifications enable row level security;
alter table public.feedback enable row level security;
alter table public.contact_submissions enable row level security;

-- Public read access to non-sensitive reference tables; locations restricted to authenticated institution members
create policy "Public read institutions" on public.institutions for select using (true);
create policy "Public read departments" on public.departments for select using (true);
create policy "Public read categories" on public.categories for select using (true);
create policy "Institution members read locations" on public.locations
  for select using (
    auth.uid() is not null
    and institution_id = public.current_user_institution()
  );

create policy "Admins manage locations" on public.locations
  for all using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

create policy "Admins manage categories" on public.categories
  for all using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- Profiles policies (authenticated institution members only)
create policy "Institution members read profile names" on public.profiles
  for select using (
    auth.uid() = id
    or (
      auth.uid() is not null
      and institution_id = public.current_user_institution()
    )
  );
create policy "Users update own profile" on public.profiles
  for update using (auth.uid() = id)
  with check (auth.uid() = id);

-- User roles policies (users can read own role; admins read institution roles; NO public self-promotion)
create policy "Users read own role" on public.user_roles
  for select using (auth.uid() = user_id or public.current_user_role() = 'admin');

-- Issues policies (strictly restricted to verified institution members; staff see assigned or own)
create policy "Authorized institution members read issues" on public.issues
  for select using (
    auth.uid() is not null
    and institution_id = public.current_user_institution()
    and (
      (
        public.current_user_role() = 'admin'
      )
      or (
        public.current_user_role() = 'staff'
        and (
          reporter_id = auth.uid()
          or exists (
            select 1 from public.issue_assignments ia
            where ia.issue_id = issues.id and ia.assigned_to = auth.uid()
          )
        )
      )
      or (
        public.current_user_role() = 'student'
        and (status <> 'rejected' or reporter_id = auth.uid())
      )
    )
  );

create policy "Authenticated institution members create issues as self" on public.issues
  for insert with check (
    auth.uid() = reporter_id
    and institution_id = public.current_user_institution()
    and status = 'submitted'
  );

create policy "Admin or assigned staff or reporter updates issues" on public.issues
  for update using (
    auth.uid() is not null
    and institution_id = public.current_user_institution()
    and (
      public.current_user_role() = 'admin'
      or (
        public.current_user_role() = 'staff'
        and exists (
          select 1 from public.issue_assignments ia
          where ia.issue_id = issues.id and ia.assigned_to = auth.uid()
        )
      )
      or reporter_id = auth.uid()
    )
  );

-- Issue images policies (institution-scoped)
create policy "Institution members read issue images" on public.issue_images
  for select using (
    auth.uid() is not null
    and exists (
      select 1 from public.issues i
      where i.id = issue_images.issue_id
        and i.institution_id = public.current_user_institution()
    )
  );
create policy "Authenticated users upload own issue images" on public.issue_images
  for insert with check (auth.uid() = uploaded_by);

-- Issue votes policies (institution-scoped)
create policy "Institution members read votes" on public.issue_votes
  for select using (
    auth.uid() is not null
    and exists (
      select 1 from public.issues i
      where i.id = issue_votes.issue_id
        and i.institution_id = public.current_user_institution()
    )
  );
create policy "Authenticated users vote once" on public.issue_votes
  for insert with check (auth.uid() = user_id);
create policy "Users remove own vote" on public.issue_votes
  for delete using (auth.uid() = user_id);

-- Comments policies (institution-scoped)
create policy "Institution members read visible comments" on public.comments
  for select using (
    auth.uid() is not null
    and exists (
      select 1 from public.issues i
      where i.id = comments.issue_id
        and i.institution_id = public.current_user_institution()
    )
    and (not is_moderated or public.current_user_role() = 'admin' or user_id = auth.uid())
  );
create policy "Authenticated users post comments" on public.comments
  for insert with check (auth.uid() = user_id);
create policy "Admins moderate comments" on public.comments
  for update using (public.current_user_role() = 'admin' or auth.uid() = user_id);

-- Assignments policies
create policy "Staff and admins view assignments" on public.issue_assignments
  for select using (
    assigned_to = auth.uid()
    or public.current_user_role() = 'admin'
  );
create policy "Admins manage assignments" on public.issue_assignments
  for all using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- History policies (institution-scoped)
create policy "Institution members read issue history" on public.issue_history
  for select using (
    auth.uid() is not null
    and exists (
      select 1 from public.issues i
      where i.id = issue_history.issue_id
        and i.institution_id = public.current_user_institution()
    )
  );
create policy "Authenticated users record history" on public.issue_history
  for insert with check (auth.uid() is not null);

-- Notifications policies
create policy "Users read own notifications" on public.notifications
  for select using (auth.uid() = user_id);
create policy "Users mark own notifications read" on public.notifications
  for update using (auth.uid() = user_id);
create policy "Authenticated users create notifications" on public.notifications
  for insert with check (auth.uid() is not null);

-- Feedback policies (institution-scoped)
create policy "Institution members read feedback" on public.feedback
  for select using (
    auth.uid() is not null
    and exists (
      select 1 from public.issues i
      where i.id = feedback.issue_id
        and i.institution_id = public.current_user_institution()
    )
  );
create policy "Authenticated reporters submit feedback" on public.feedback
  for insert with check (auth.uid() = user_id);

-- Contact submissions policies
create policy "Anyone can submit contact form" on public.contact_submissions
  for insert with check (true);
create policy "Admins view contact submissions" on public.contact_submissions
  for select using (public.current_user_role() = 'admin');

-- Storage bucket for issue & resolution evidence
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'issue-evidence',
  'issue-evidence',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

create policy "Authenticated users upload issue evidence"
on storage.objects for insert to authenticated
with check (bucket_id = 'issue-evidence' and split_part(name, '/', 1) = auth.uid()::text);

create policy "Authenticated or signed access to issue evidence"
on storage.objects for select to authenticated
using (bucket_id = 'issue-evidence' and (
  split_part(name, '/', 1) = auth.uid()::text
  or exists (select 1 from public.issue_images img where img.storage_path = objects.name)
));

-- Explicit Data API permissions for projects without automatic table grants.
grant usage on schema public to anon, authenticated, service_role;
grant select on public.institutions, public.categories, public.departments to anon, authenticated;
grant insert on public.contact_submissions to anon, authenticated;
grant select on public.profiles, public.locations, public.user_roles, public.issues,
  public.issue_images, public.issue_votes, public.comments, public.issue_assignments,
  public.issue_history, public.notifications, public.feedback, public.contact_submissions to authenticated;
grant update (full_name, avatar_url, preferred_language, department_id) on public.profiles to authenticated;
grant insert on public.issues, public.issue_images, public.issue_votes, public.comments,
  public.issue_assignments, public.issue_history, public.notifications, public.feedback,
  public.locations, public.categories to authenticated;
grant update on public.issues, public.comments, public.issue_assignments, public.notifications,
  public.locations, public.categories to authenticated;
grant delete on public.issue_votes, public.issue_assignments, public.locations, public.categories to authenticated;
grant usage on sequence public.issue_ref_seq to authenticated, service_role;
grant select, insert, update, delete on public.institutions, public.departments, public.categories,
  public.locations, public.profiles, public.user_roles, public.issues, public.issue_images,
  public.issue_votes, public.comments, public.issue_assignments, public.issue_history,
  public.notifications, public.feedback, public.contact_submissions to service_role;
revoke execute on function public.find_similar_issues(text,uuid,uuid) from public, anon;
grant execute on function public.find_similar_issues(text,uuid,uuid) to authenticated;
grant execute on function public.current_user_role(), public.current_user_institution() to authenticated;
grant execute on function public.get_public_campus_stats() to anon, authenticated;

-- Enable Realtime replication for live multi-session synchronization
do $$
begin
  alter publication supabase_realtime add table public.issues, public.issue_assignments, public.issue_history, public.comments, public.notifications;
exception when others then
  null;
end $$;
