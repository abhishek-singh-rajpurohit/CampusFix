-- Incremental Migration 002: Institution Membership Verification & Admin Notification Helpers
-- Preserves all existing records and existing 001 schema/grants.

alter table public.institutions
  add column if not exists allowed_email_domains text[] not null default array['campusfix.demo'];

alter table public.user_roles
  add column if not exists membership_status text not null default 'verified'
  check (membership_status in ('pending', 'verified', 'rejected'));

-- Update existing demo / seeded rows to verified
update public.user_roles
set membership_status = 'verified'
where membership_status is null;

-- Update handle_new_user so public signups verify automatically ONLY for approved institutional domains
-- or remain 'pending' until an administrator verifies their campus membership.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  default_inst uuid;
  allowed_domains text[];
  email_domain text;
  initial_status text;
begin
  select id, allowed_email_domains
  into default_inst, allowed_domains
  from public.institutions
  order by created_at asc
  limit 1;

  email_domain := lower(split_part(coalesce(new.email, ''), '@', 2));

  if allowed_domains is not null and email_domain = any(allowed_domains) then
    initial_status := 'verified';
  else
    initial_status := 'pending';
  end if;

  insert into public.profiles (id, full_name, institution_id, preferred_language)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1)),
    default_inst,
    'en'
  )
  on conflict (id) do nothing;

  insert into public.user_roles (user_id, role, institution_id, membership_status)
  values (new.id, 'student', default_inst, initial_status)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

-- Helper for RLS: returns institution_id ONLY when membership_status = 'verified'
create or replace function public.current_user_institution()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select institution_id
  from public.user_roles
  where user_id = auth.uid()
    and membership_status = 'verified'
  limit 1;
$$;

-- Secure admin notification helper callable by authenticated students when submitting reports
create or replace function public.notify_institution_admins(
  p_issue_id uuid,
  p_reference_number text,
  p_title text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_inst uuid;
begin
  v_inst := public.current_user_institution();
  if v_inst is null then
    return;
  end if;

  insert into public.notifications (user_id, issue_id, message_key, message_parameters)
  select ur.user_id, p_issue_id, 'new_issue_reported',
    jsonb_build_object('reference_number', p_reference_number, 'title', p_title)
  from public.user_roles ur
  where ur.institution_id = v_inst
    and ur.role = 'admin'
    and ur.membership_status = 'verified';
end;
$$;

grant execute on function public.notify_institution_admins(uuid, text, text) to authenticated;

-- Allow admins to update membership_status on user_roles (never role promotion via self)
create policy "Admins verify institution memberships" on public.user_roles
  for update using (
    public.current_user_role() = 'admin'
    and institution_id = public.current_user_institution()
  )
  with check (
    public.current_user_role() = 'admin'
    and institution_id = public.current_user_institution()
  );

grant update (membership_status) on public.user_roles to authenticated;
