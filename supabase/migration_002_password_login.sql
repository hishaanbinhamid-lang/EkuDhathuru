-- =====================================================================
-- Eku Dhathuru — Change 002: password login + admin approval (no SMS)
-- Run once in Supabase > SQL Editor AFTER schema.sql
-- =====================================================================

-- 1. Account status on profiles ---------------------------------------
alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists status text not null default 'pending';
alter table public.profiles add column if not exists approved_at timestamptz;
alter table public.profiles drop constraint if exists profiles_status_check;
alter table public.profiles add constraint profiles_status_check
  check (status in ('pending', 'approved', 'rejected'));

-- 2. New users get a profile filled from their sign-up details ---------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_phone text := coalesce(new.raw_user_meta_data->>'phone', new.phone);
begin
  insert into public.profiles (id, phone, email, full_name, address, contact_number, status)
  values (
    new.id,
    v_phone,
    case when new.email like '%@traveler.ekudhathuru.app' then null else new.email end,
    nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
    nullif(trim(new.raw_user_meta_data->>'address'), ''),
    coalesce(nullif(new.raw_user_meta_data->>'contact_number', ''), right(coalesce(v_phone, ''), 7)),
    'pending'
  )
  on conflict (id) do nothing;
  return new;
end $$;

-- 3. Only the admin can change role or approval status ------------------
create or replace function public.protect_profile_role()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (new.role is distinct from old.role or new.status is distinct from old.status)
     and auth.uid() is not null and not public.is_admin() then
    raise exception 'You are not allowed to change this';
  end if;
  if new.status = 'approved' and old.status is distinct from 'approved' then
    new.approved_at := now();
  end if;
  return new;
end $$;

create or replace function public.is_approved()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and status = 'approved');
$$;

-- 4. Only approved travelers can request seats -------------------------
drop policy if exists "requests insert own" on public.trip_requests;
create policy "requests insert own" on public.trip_requests for insert to authenticated
  with check (user_id = auth.uid() and status = 'waiting' and trip_id is null and public.is_approved());

-- 5. Traveler registration with phone number + password ----------------
-- The phone number is turned into a login name like 9607771234@traveler.ekudhathuru.app
-- (no email or SMS is ever sent to it).
create or replace function public.register_traveler(
  p_phone text, p_password text, p_full_name text, p_address text, p_contact text
) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_digits text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_contact text := regexp_replace(coalesce(p_contact, ''), '\D', '', 'g');
  v_email text;
  v_id uuid := gen_random_uuid();
begin
  if length(v_digits) = 7 then v_digits := '960' || v_digits; end if;
  if v_digits !~ '^960[0-9]{7}$' then
    raise exception 'Please enter a valid 7-digit Maldives phone number';
  end if;
  if length(coalesce(p_password, '')) < 6 then
    raise exception 'Password must be at least 6 characters';
  end if;
  if length(trim(coalesce(p_full_name, ''))) < 2 then raise exception 'Please enter your full name'; end if;
  if length(trim(coalesce(p_address, ''))) < 2 then raise exception 'Please enter your address'; end if;

  v_email := v_digits || '@traveler.ekudhathuru.app';
  if exists (select 1 from auth.users where email = v_email) then
    raise exception 'This phone number is already registered. Please log in.';
  end if;

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email,
    extensions.crypt(p_password, extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object(
      'phone', v_digits,
      'full_name', trim(p_full_name),
      'address', trim(p_address),
      'contact_number', coalesce(nullif(v_contact, ''), right(v_digits, 7))
    ),
    now(), now(), '', '', '', ''
  );

  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    v_id::text, v_id,
    jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true, 'phone_verified', false),
    'email', now(), now(), now()
  );
end $$;

-- 6. Admin can set a new password for a traveler who forgot it ---------
create or replace function public.admin_set_password(p_user uuid, p_password text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only the admin can do this'; end if;
  if length(coalesce(p_password, '')) < 6 then raise exception 'Password must be at least 6 characters'; end if;
  update auth.users
     set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')), updated_at = now()
   where id = p_user;
  if not found then raise exception 'User not found'; end if;
end $$;

revoke execute on function public.register_traveler(text, text, text, text, text) from public;
grant execute on function public.register_traveler(text, text, text, text, text) to anon, authenticated;
revoke execute on function public.admin_set_password(uuid, text) from public, anon;
grant execute on function public.admin_set_password(uuid, text) to authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.protect_profile_role() from public, anon, authenticated;
