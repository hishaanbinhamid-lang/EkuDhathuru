-- =====================================================================
-- Eku Dhathuru — Supabase database schema
-- Run this whole file once in Supabase > SQL Editor > New query > Run
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- TABLES
-- ---------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  phone text,
  full_name text,
  address text,
  contact_number text,
  role text not null default 'traveler' check (role in ('traveler', 'admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.islands (
  id serial primary key,
  name text not null,
  atoll text not null check (atoll in ('HA', 'HDh', 'Sh', 'Other')),
  type text not null default 'Inhabited',
  active boolean not null default true,
  sort_order int not null default 20,
  unique (name, atoll)
);

create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  bml_account_name text not null default 'Hamid Rasheed',
  bml_account_number text not null default '7703243837101',
  contact_number text not null default '7437779',
  refund_cutoff_hours int not null default 24,
  payment_deadline_hours int not null default 2,
  default_service_fee numeric(10,2) not null default 0,
  rounding int not null default 5,
  updated_at timestamptz not null default now()
);
insert into public.settings (id) values (1) on conflict (id) do nothing;

create table if not exists public.trips (
  id uuid primary key default gen_random_uuid(),
  island_id int references public.islands(id),
  destination text not null,
  vessel_name text not null,
  vessel_contact text,
  capacity int not null check (capacity > 0),
  departure_at timestamptz not null,
  meeting_point text not null default 'Nellaidhoo jetty',
  return_at timestamptz,
  vessel_cost numeric(10,2) not null default 0,
  service_fee numeric(10,2) not null default 0,
  price_per_seat numeric(10,2) not null,
  payment_deadline timestamptz not null,
  status text not null default 'open' check (status in ('open', 'cancelled', 'completed')),
  cancel_reason text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.trip_requests (
  id uuid primary key default gen_random_uuid(),
  booking_code text not null unique
    default ('ED-' || upper(substr(md5(gen_random_uuid()::text), 1, 6))),
  user_id uuid not null references public.profiles(id) on delete cascade,
  island_id int references public.islands(id),
  destination_other text,
  travel_date date not null,
  preferred_time text not null default 'any'
    check (preferred_time in ('morning', 'afternoon', 'evening', 'any')),
  seats int not null default 1 check (seats between 1 and 10),
  infants int not null default 0 check (infants between 0 and 5),
  trip_type text not null default 'one_way' check (trip_type in ('one_way', 'return')),
  return_date date,
  return_time text check (return_time in ('morning', 'afternoon', 'evening', 'any')),
  note text,
  status text not null default 'waiting' check (status in (
    'waiting', 'payment_due', 'slip_uploaded', 'slip_rejected', 'confirmed',
    'cancelled_by_traveler', 'trip_cancelled', 'refund_due', 'refunded',
    'expired', 'completed'
  )),
  trip_id uuid references public.trips(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (island_id is not null or length(trim(coalesce(destination_other, ''))) > 0),
  check (trip_type = 'one_way' or (return_date is not null and return_date >= travel_date))
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.trip_requests(id) on delete cascade,
  amount numeric(10,2) not null,
  slip_path text not null,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'cancelled')),
  reject_reason text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create table if not exists public.refunds (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.trip_requests(id) on delete cascade,
  amount numeric(10,2) not null default 0,
  reason text,
  status text not null default 'due' check (status in ('due', 'refunded')),
  created_at timestamptz not null default now(),
  refunded_at timestamptz
);

create index if not exists trip_requests_user_idx on public.trip_requests(user_id);
create index if not exists trip_requests_status_idx on public.trip_requests(status, travel_date);
create index if not exists trip_requests_trip_idx on public.trip_requests(trip_id);
create index if not exists payments_request_idx on public.payments(request_id);
create index if not exists refunds_request_idx on public.refunds(request_id);

-- ---------------------------------------------------------------------
-- HELPERS & TRIGGERS
-- ---------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- Create a profile automatically when someone logs in for the first time
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, phone, contact_number)
  values (new.id, new.phone, right(coalesce(new.phone, ''), 7))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Travelers cannot make themselves admin
create or replace function public.protect_profile_role()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null and not public.is_admin() then
    raise exception 'You are not allowed to change the role';
  end if;
  return new;
end $$;

drop trigger if exists protect_profile_role on public.profiles;
create trigger protect_profile_role
  before update on public.profiles
  for each row execute function public.protect_profile_role();

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists trip_requests_touch on public.trip_requests;
create trigger trip_requests_touch
  before update on public.trip_requests
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- ROW LEVEL SECURITY
-- ---------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.islands enable row level security;
alter table public.settings enable row level security;
alter table public.trips enable row level security;
alter table public.trip_requests enable row level security;
alter table public.payments enable row level security;
alter table public.refunds enable row level security;

-- profiles
drop policy if exists "profiles select" on public.profiles;
create policy "profiles select" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
drop policy if exists "profiles update" on public.profiles;
create policy "profiles update" on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- islands
drop policy if exists "islands read" on public.islands;
create policy "islands read" on public.islands for select to anon, authenticated
  using (active or public.is_admin());
drop policy if exists "islands admin insert" on public.islands;
create policy "islands admin insert" on public.islands for insert to authenticated
  with check (public.is_admin());
drop policy if exists "islands admin update" on public.islands;
create policy "islands admin update" on public.islands for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "islands admin delete" on public.islands;
create policy "islands admin delete" on public.islands for delete to authenticated
  using (public.is_admin());

-- settings (public read: contact number and BML account are shown on the site)
drop policy if exists "settings read" on public.settings;
create policy "settings read" on public.settings for select to anon, authenticated using (true);
drop policy if exists "settings admin update" on public.settings;
create policy "settings admin update" on public.settings for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- trip_requests
drop policy if exists "requests select" on public.trip_requests;
create policy "requests select" on public.trip_requests for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
drop policy if exists "requests insert own" on public.trip_requests;
create policy "requests insert own" on public.trip_requests for insert to authenticated
  with check (user_id = auth.uid() and status = 'waiting' and trip_id is null);
drop policy if exists "requests admin update" on public.trip_requests;
create policy "requests admin update" on public.trip_requests for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "requests admin delete" on public.trip_requests;
create policy "requests admin delete" on public.trip_requests for delete to authenticated
  using (public.is_admin());

-- trips: travelers see only trips they are part of
drop policy if exists "trips select" on public.trips;
create policy "trips select" on public.trips for select to authenticated
  using (
    public.is_admin()
    or exists (select 1 from public.trip_requests r where r.trip_id = trips.id and r.user_id = auth.uid())
  );
drop policy if exists "trips admin all" on public.trips;
create policy "trips admin all" on public.trips for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- payments
drop policy if exists "payments select" on public.payments;
create policy "payments select" on public.payments for select to authenticated
  using (
    public.is_admin()
    or exists (select 1 from public.trip_requests r where r.id = payments.request_id and r.user_id = auth.uid())
  );
drop policy if exists "payments admin update" on public.payments;
create policy "payments admin update" on public.payments for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- refunds
drop policy if exists "refunds select" on public.refunds;
create policy "refunds select" on public.refunds for select to authenticated
  using (
    public.is_admin()
    or exists (select 1 from public.trip_requests r where r.id = refunds.request_id and r.user_id = auth.uid())
  );
drop policy if exists "refunds admin update" on public.refunds;
create policy "refunds admin update" on public.refunds for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------
-- STORAGE: private bucket for payment slips (max 5 MB, images or PDF)
-- Files are saved as  slips/<user id>/<file name>
-- ---------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('slips', 'slips', false, 5242880,
        array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'application/pdf'])
on conflict (id) do nothing;

drop policy if exists "slips upload own folder" on storage.objects;
create policy "slips upload own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'slips' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "slips read own or admin" on storage.objects;
create policy "slips read own or admin" on storage.objects for select to authenticated
  using (bucket_id = 'slips' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

-- ---------------------------------------------------------------------
-- FUNCTIONS (the site calls these for every important action)
-- ---------------------------------------------------------------------

-- Public: trips that are open, with seats left (no names shown)
create or replace function public.get_open_trips()
returns table (
  id uuid, island_id int, destination text, departure_at timestamptz, return_at timestamptz,
  meeting_point text, price_per_seat numeric, capacity int, seats_taken int, payment_deadline timestamptz
)
language sql stable security definer set search_path = public as $$
  select t.id, t.island_id, t.destination, t.departure_at, t.return_at, t.meeting_point,
         t.price_per_seat, t.capacity,
         coalesce((select sum(r.seats) from public.trip_requests r
                   where r.trip_id = t.id
                     and r.status in ('payment_due', 'slip_uploaded', 'slip_rejected', 'confirmed')), 0)::int,
         t.payment_deadline
  from public.trips t
  where t.status = 'open' and t.departure_at > now()
  order by t.departure_at;
$$;

-- Public: how many seats are wanted per destination and date (counts only)
create or replace function public.get_public_demand()
returns table (island_id int, destination text, travel_date date, seats int, requests int)
language sql stable security definer set search_path = public as $$
  select r.island_id,
         coalesce(i.name, initcap(trim(r.destination_other))) as destination,
         r.travel_date,
         sum(r.seats)::int,
         count(*)::int
  from public.trip_requests r
  left join public.islands i on i.id = r.island_id
  where r.status = 'waiting'
    and r.travel_date >= (now() at time zone 'Indian/Maldives')::date
  group by 1, 2, 3
  order by 3, 4 desc;
$$;

-- Marks unpaid seats and old requests as expired (safe for anyone to call)
create or replace function public.expire_overdue()
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.trip_requests r
     set status = 'expired'
    from public.trips t
   where r.trip_id = t.id
     and r.status in ('payment_due', 'slip_rejected')
     and t.payment_deadline < now();

  update public.trip_requests
     set status = 'expired'
   where status = 'waiting'
     and travel_date < (now() at time zone 'Indian/Maldives')::date;
end $$;

-- Admin: arrange a trip from waiting requests and calculate price per seat
create or replace function public.create_trip(
  p_island_id int,
  p_destination text,
  p_vessel_name text,
  p_vessel_contact text,
  p_capacity int,
  p_departure_at timestamptz,
  p_meeting_point text,
  p_return_at timestamptz,
  p_vessel_cost numeric,
  p_service_fee numeric,
  p_price_override numeric,
  p_notes text,
  p_request_ids uuid[]
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_trip uuid;
  v_seats int;
  v_price numeric;
  v_round int;
  s public.settings%rowtype;
begin
  if not public.is_admin() then raise exception 'Only the admin can arrange trips'; end if;
  if p_departure_at <= now() then raise exception 'Departure time must be in the future'; end if;

  select * into s from public.settings where id = 1;
  v_round := greatest(coalesce(s.rounding, 1), 1);

  select coalesce(sum(seats), 0) into v_seats
    from public.trip_requests
   where id = any(p_request_ids) and status = 'waiting';

  if v_seats = 0 then raise exception 'Select at least one waiting request'; end if;
  if v_seats > p_capacity then
    raise exception 'Selected seats (%) are more than the vessel capacity (%)', v_seats, p_capacity;
  end if;

  if p_price_override is not null and p_price_override > 0 then
    v_price := p_price_override;
  else
    v_price := ceil(((coalesce(p_vessel_cost, 0) + coalesce(p_service_fee, 0)) / v_seats) / v_round) * v_round;
  end if;

  insert into public.trips (
    island_id, destination, vessel_name, vessel_contact, capacity, departure_at, meeting_point,
    return_at, vessel_cost, service_fee, price_per_seat, payment_deadline, notes
  ) values (
    p_island_id, p_destination, p_vessel_name, p_vessel_contact, p_capacity, p_departure_at,
    coalesce(nullif(trim(p_meeting_point), ''), 'Nellaidhoo jetty'),
    p_return_at, coalesce(p_vessel_cost, 0), coalesce(p_service_fee, 0), v_price,
    p_departure_at - make_interval(hours => s.payment_deadline_hours), p_notes
  ) returning id into v_trip;

  update public.trip_requests
     set status = 'payment_due', trip_id = v_trip
   where id = any(p_request_ids) and status = 'waiting';

  return v_trip;
end $$;

-- Admin: add more waiting requests to an open trip (price stays the same)
create or replace function public.add_requests_to_trip(p_trip_id uuid, p_request_ids uuid[])
returns void language plpgsql security definer set search_path = public as $$
declare
  t public.trips%rowtype;
  v_taken int;
  v_new int;
begin
  if not public.is_admin() then raise exception 'Only the admin can do this'; end if;
  select * into t from public.trips where id = p_trip_id;
  if not found or t.status <> 'open' then raise exception 'Trip is not open'; end if;

  select coalesce(sum(seats), 0) into v_taken from public.trip_requests
   where trip_id = p_trip_id and status in ('payment_due', 'slip_uploaded', 'slip_rejected', 'confirmed');
  select coalesce(sum(seats), 0) into v_new from public.trip_requests
   where id = any(p_request_ids) and status = 'waiting';

  if v_taken + v_new > t.capacity then
    raise exception 'Not enough seats: % taken, % requested, capacity %', v_taken, v_new, t.capacity;
  end if;

  update public.trip_requests set status = 'payment_due', trip_id = p_trip_id
   where id = any(p_request_ids) and status = 'waiting';
end $$;

-- Admin: take an unpaid request out of a trip (back to waiting)
create or replace function public.remove_request_from_trip(p_request_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only the admin can do this'; end if;
  update public.trip_requests set status = 'waiting', trip_id = null
   where id = p_request_id and status in ('payment_due', 'slip_rejected');
  if not found then raise exception 'Only unpaid requests can be removed from a trip'; end if;
end $$;

-- Traveler: register an uploaded payment slip
create or replace function public.submit_slip(p_request_id uuid, p_slip_path text)
returns void language plpgsql security definer set search_path = public as $$
declare
  r public.trip_requests%rowtype;
  t public.trips%rowtype;
begin
  select * into r from public.trip_requests where id = p_request_id and user_id = auth.uid() for update;
  if not found then raise exception 'Request not found'; end if;
  if r.status not in ('payment_due', 'slip_rejected') then
    raise exception 'This request is not waiting for payment';
  end if;

  select * into t from public.trips where id = r.trip_id;
  if t.status <> 'open' then raise exception 'This trip is no longer open'; end if;
  if now() > t.payment_deadline then raise exception 'The payment deadline has passed'; end if;
  if split_part(p_slip_path, '/', 1) <> auth.uid()::text then raise exception 'Invalid file'; end if;

  insert into public.payments (request_id, amount, slip_path)
  values (r.id, t.price_per_seat * r.seats, p_slip_path);

  update public.trip_requests set status = 'slip_uploaded' where id = r.id;
end $$;

-- Admin: approve or reject a slip
create or replace function public.review_payment(p_payment_id uuid, p_approve boolean, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
declare
  p public.payments%rowtype;
begin
  if not public.is_admin() then raise exception 'Only the admin can review payments'; end if;
  select * into p from public.payments where id = p_payment_id for update;
  if not found or p.status <> 'pending' then raise exception 'This slip has already been reviewed'; end if;

  if p_approve then
    update public.payments set status = 'approved', reviewed_at = now() where id = p.id;
    update public.trip_requests set status = 'confirmed'
     where id = p.request_id and status = 'slip_uploaded';
  else
    update public.payments set status = 'rejected', reject_reason = p_reason, reviewed_at = now() where id = p.id;
    update public.trip_requests set status = 'slip_rejected'
     where id = p.request_id and status = 'slip_uploaded';
  end if;
end $$;

-- Traveler: cancel own request (refund only before the cut-off)
create or replace function public.cancel_my_request(p_request_id uuid)
returns text language plpgsql security definer set search_path = public as $$
declare
  r public.trip_requests%rowtype;
  t public.trips%rowtype;
  s public.settings%rowtype;
  v_paid numeric;
begin
  select * into r from public.trip_requests where id = p_request_id and user_id = auth.uid() for update;
  if not found then raise exception 'Request not found'; end if;

  if r.status in ('waiting', 'payment_due', 'slip_rejected') then
    update public.trip_requests set status = 'cancelled_by_traveler' where id = r.id;
    return 'cancelled';
  end if;

  if r.status in ('slip_uploaded', 'confirmed') then
    select * into t from public.trips where id = r.trip_id;
    select * into s from public.settings where id = 1;
    if t.departure_at <= now() then raise exception 'This trip has already departed'; end if;

    select coalesce(sum(amount), 0) into v_paid from public.payments
     where request_id = r.id and status in ('pending', 'approved');
    update public.payments set status = 'cancelled' where request_id = r.id and status = 'pending';

    if now() <= t.departure_at - make_interval(hours => s.refund_cutoff_hours) then
      update public.trip_requests set status = 'refund_due' where id = r.id;
      insert into public.refunds (request_id, amount, reason)
      values (r.id, v_paid, 'Cancelled by traveler before the refund cut-off');
      return 'refund_due';
    else
      update public.trip_requests set status = 'cancelled_by_traveler' where id = r.id;
      return 'cancelled_no_refund';
    end if;
  end if;

  raise exception 'This request can no longer be cancelled';
end $$;

-- Admin: cancel a whole trip (paid travelers get a refund)
create or replace function public.cancel_trip(p_trip_id uuid, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
declare
  r record;
  v_paid numeric;
begin
  if not public.is_admin() then raise exception 'Only the admin can cancel trips'; end if;
  update public.trips set status = 'cancelled', cancel_reason = p_reason
   where id = p_trip_id and status = 'open';
  if not found then raise exception 'Trip is not open'; end if;

  for r in select * from public.trip_requests
            where trip_id = p_trip_id and status in ('slip_uploaded', 'confirmed') loop
    select coalesce(sum(amount), 0) into v_paid from public.payments
     where request_id = r.id and status in ('pending', 'approved');
    update public.payments set status = 'cancelled' where request_id = r.id and status = 'pending';
    insert into public.refunds (request_id, amount, reason)
    values (r.id, v_paid, 'Trip cancelled: ' || coalesce(p_reason, ''));
    update public.trip_requests set status = 'refund_due' where id = r.id;
  end loop;

  update public.trip_requests set status = 'trip_cancelled'
   where trip_id = p_trip_id and status in ('payment_due', 'slip_rejected');
end $$;

-- Admin: mark a trip as done
create or replace function public.complete_trip(p_trip_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only the admin can do this'; end if;
  if exists (select 1 from public.trip_requests where trip_id = p_trip_id and status = 'slip_uploaded') then
    raise exception 'Please review the pending payment slips for this trip first';
  end if;
  update public.trips set status = 'completed' where id = p_trip_id and status = 'open';
  if not found then raise exception 'Trip is not open'; end if;
  update public.trip_requests set status = 'completed' where trip_id = p_trip_id and status = 'confirmed';
  update public.trip_requests set status = 'expired'
   where trip_id = p_trip_id and status in ('payment_due', 'slip_rejected');
end $$;

-- Admin: mark a refund as sent
create or replace function public.mark_refunded(p_refund_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_request uuid;
begin
  if not public.is_admin() then raise exception 'Only the admin can do this'; end if;
  update public.refunds set status = 'refunded', refunded_at = now()
   where id = p_refund_id and status = 'due'
  returning request_id into v_request;
  if v_request is null then raise exception 'Refund not found or already sent'; end if;
  update public.trip_requests set status = 'refunded' where id = v_request and status = 'refund_due';
end $$;

grant execute on function public.get_open_trips() to anon, authenticated;
grant execute on function public.get_public_demand() to anon, authenticated;
grant execute on function public.expire_overdue() to anon, authenticated;

-- Lock down who can call what
alter function public.touch_updated_at() set search_path = public;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.protect_profile_role() from public, anon, authenticated;
revoke execute on function public.create_trip(int, text, text, text, int, timestamptz, text, timestamptz, numeric, numeric, numeric, text, uuid[]) from public, anon;
revoke execute on function public.add_requests_to_trip(uuid, uuid[]) from public, anon;
revoke execute on function public.remove_request_from_trip(uuid) from public, anon;
revoke execute on function public.submit_slip(uuid, text) from public, anon;
revoke execute on function public.review_payment(uuid, boolean, text) from public, anon;
revoke execute on function public.cancel_my_request(uuid) from public, anon;
revoke execute on function public.cancel_trip(uuid, text) from public, anon;
revoke execute on function public.complete_trip(uuid) from public, anon;
revoke execute on function public.mark_refunded(uuid) from public, anon;
grant execute on function public.create_trip(int, text, text, text, int, timestamptz, text, timestamptz, numeric, numeric, numeric, text, uuid[]) to authenticated;
grant execute on function public.add_requests_to_trip(uuid, uuid[]) to authenticated;
grant execute on function public.remove_request_from_trip(uuid) to authenticated;
grant execute on function public.submit_slip(uuid, text) to authenticated;
grant execute on function public.review_payment(uuid, boolean, text) to authenticated;
grant execute on function public.cancel_my_request(uuid) to authenticated;
grant execute on function public.cancel_trip(uuid, text) to authenticated;
grant execute on function public.complete_trip(uuid) to authenticated;
grant execute on function public.mark_refunded(uuid) to authenticated;

-- Optional: if you enable the pg_cron extension (Database > Extensions),
-- this expires unpaid seats every 10 minutes even when nobody opens the site:
-- select cron.schedule('expire-overdue', '*/10 * * * *', 'select public.expire_overdue()');

-- ---------------------------------------------------------------------
-- ISLAND LIST: all islands of Haa Alifu, Haa Dhaalu and Shaviyani
-- Source: https://www.atollsofmaldives.gov.mv/atolls (30 Nov 2026)
-- Nellaidhoo is not included because it is the starting point.
-- ---------------------------------------------------------------------
insert into public.islands (name, atoll, type, sort_order) values
  ('Alidhoo', 'HA', 'Resort', 20),
  ('Alidhuffarufinolhu', 'HA', 'Resort', 20),
  ('Baarah', 'HA', 'Inhabited', 10),
  ('Beenaafushi (Bibeerah)', 'HA', 'Uninhabited', 20),
  ('Berinmadhoo', 'HA', 'Proposed resort', 20),
  ('Dhapparuhuraa', 'HA', 'Uninhabited', 20),
  ('Dhihdhoo', 'HA', 'Inhabited', 10),
  ('Dhonakulhi', 'HA', 'Resort', 20),
  ('Filladhoo', 'HA', 'Inhabited', 10),
  ('Gaamathikulhudhoo', 'HA', 'Resort', 20),
  ('Gaafushi', 'HA', 'Uninhabited', 20),
  ('Gallandhoo', 'HA', 'Protected', 20),
  ('Govvaafushi', 'HA', 'Uninhabited', 20),
  ('Hathifushi', 'HA', 'Uninhabited', 20),
  ('Huvahandhoo', 'HA', 'Uninhabited', 20),
  ('Huvarafushi', 'HA', 'Inhabited', 10),
  ('Ihavandhoo', 'HA', 'Inhabited', 10),
  ('Innafinolhu', 'HA', 'Protected', 20),
  ('Kan''daalifinolhu', 'HA', 'Uninhabited', 20),
  ('Kelaa', 'HA', 'Inhabited', 10),
  ('Kudafinolhu', 'HA', 'Uninhabited', 20),
  ('Maafahi', 'HA', 'Industrial', 20),
  ('Maafinolhu', 'HA', 'Resort', 20),
  ('Maarandhoo', 'HA', 'Inhabited', 10),
  ('Maarandhoofarufinolhu', 'HA', 'Uninhabited', 20),
  ('Madulu', 'HA', 'Uninhabited', 20),
  ('Manafaru', 'HA', 'Resort', 20),
  ('Matheerah', 'HA', 'Uninhabited', 20),
  ('Medhafushi (Medhufinolhu)', 'HA', 'Resort', 20),
  ('Mulhadhoo', 'HA', 'Inhabited', 10),
  ('Mulidhoo', 'HA', 'Uninhabited', 20),
  ('Muraidhoo', 'HA', 'Inhabited', 10),
  ('Naridhoo', 'HA', 'Resort', 20),
  ('Thakandhoo', 'HA', 'Inhabited', 10),
  ('Thuraakunu', 'HA', 'Inhabited', 10),
  ('Uligamu', 'HA', 'Inhabited', 10),
  ('Umuraiyfinolhu', 'HA', 'Uninhabited', 20),
  ('Un''gulifinolhu', 'HA', 'Uninhabited', 20),
  ('Utheemu', 'HA', 'Inhabited', 10),
  ('Van''gaaru', 'HA', 'Uninhabited', 20),
  ('Vashafaru', 'HA', 'Inhabited', 10),
  ('Velifinolhu', 'HA', 'Uninhabited', 20),
  ('Dhigufaruhuraa', 'HA', 'Uninhabited', 20),
  ('Dhipparufushi', 'HDh', 'Uninhabited', 20),
  ('Faridhoo', 'HDh', 'Uninhabited', 20),
  ('Fenboahuraa', 'HDh', 'Uninhabited', 20),
  ('Finey', 'HDh', 'Inhabited', 10),
  ('Hanimaadhoo', 'HDh', 'Inhabited', 10),
  ('Hirimaradhoo', 'HDh', 'Inhabited', 10),
  ('Hirinaidhoo', 'HDh', 'Uninhabited', 20),
  ('Hon''daafushi', 'HDh', 'Proposed resort', 20),
  ('Hon''daidhoo', 'HDh', 'Industrial', 20),
  ('Innafushi', 'HDh', 'Protected', 20),
  ('Kanamana', 'HDh', 'Uninhabited', 20),
  ('Kattalafushi', 'HDh', 'Uninhabited', 20),
  ('Keylakunu', 'HDh', 'Protected', 20),
  ('Kudafarufasgandu', 'HDh', 'Resort', 20),
  ('Kudamuraidhoo', 'HDh', 'Uninhabited', 20),
  ('Kulhudhuffushi', 'HDh', 'Inhabited', 0),
  ('Kumundhoo', 'HDh', 'Inhabited', 10),
  ('Kun''burudhoo', 'HDh', 'Inhabited', 10),
  ('Kuredhigadu (Huskuredhi)', 'HDh', 'Uninhabited', 20),
  ('Kurin''bee', 'HDh', 'Inhabited', 10),
  ('Maavaidhoo', 'HDh', 'Uninhabited', 20),
  ('Makunudhoo', 'HDh', 'Inhabited', 10),
  ('Muiri', 'HDh', 'Resort', 20),
  ('Naagoashi', 'HDh', 'Proposed resort', 20),
  ('Naivaadhoo', 'HDh', 'Inhabited', 10),
  ('Neykurendhoo', 'HDh', 'Inhabited', 10),
  ('Nolhivaramu', 'HDh', 'Inhabited', 10),
  ('Nolhivaranfaru', 'HDh', 'Inhabited', 10),
  ('Ruffushi', 'HDh', 'Uninhabited', 20),
  ('Theefaridhoo', 'HDh', 'Industrial', 20),
  ('Vaikaradhoo', 'HDh', 'Inhabited', 10),
  ('Vaikaramuraidhoo', 'HDh', 'Industrial', 20),
  ('Veligan''du (Veligau)', 'HDh', 'Uninhabited', 20),
  ('Bileiyfahi', 'Sh', 'Inhabited', 10),
  ('Bis alhaahuraa', 'Sh', 'Uninhabited', 20),
  ('Boduhuraa', 'Sh', 'Uninhabited', 20),
  ('Bolissafaru', 'Sh', 'Protected', 20),
  ('Dhigurah', 'Sh', 'Uninhabited', 20),
  ('Dholhiyadhoo', 'Sh', 'Resort', 20),
  ('Dholhiyadhookudarah', 'Sh', 'Uninhabited', 20),
  ('Dhonvelihuraa (Thahbeyhuraa)', 'Sh', 'Uninhabited', 20),
  ('Ekasdhoo', 'Sh', 'Industrial', 20),
  ('Eriadhoo', 'Sh', 'Industrial', 20),
  ('Farukolhu', 'Sh', 'Protected', 20),
  ('Feevah', 'Sh', 'Inhabited', 10),
  ('Feydhoo', 'Sh', 'Inhabited', 10),
  ('Firubaidhoo', 'Sh', 'Uninhabited', 20),
  ('Foakaidhoo', 'Sh', 'Inhabited', 10),
  ('Funadhoo', 'Sh', 'Inhabited', 10),
  ('Fushifaru', 'Sh', 'Resort', 20),
  ('Gaakoshibi', 'Sh', 'Resort', 20),
  ('Gallaidhoo', 'Sh', 'Uninhabited', 20),
  ('Goidhoo', 'Sh', 'Inhabited', 10),
  ('Gonaafarufinolhu', 'Sh', 'Uninhabited', 20),
  ('Horubadhoo (Hirubadhoo)', 'Sh', 'Uninhabited', 20),
  ('Hurasfaru', 'Sh', 'Uninhabited', 20),
  ('Kakaa eriyadhoo', 'Sh', 'Uninhabited', 20),
  ('Kan''baalifaru', 'Sh', 'Proposed resort', 20),
  ('Kan''ditheemu', 'Sh', 'Inhabited', 10),
  ('Keekimini', 'Sh', 'Industrial', 20),
  ('Komandoo', 'Sh', 'Inhabited', 10),
  ('Kudadhoo', 'Sh', 'Uninhabited', 20),
  ('Kudafarufinolhu', 'Sh', 'Uninhabited', 20),
  ('Kudalhaimendhoo', 'Sh', 'Resort', 20),
  ('Lhaimagu', 'Sh', 'Inhabited', 10),
  ('Maakan''doodhoo', 'Sh', 'Uninhabited', 20),
  ('Maaun''goodhoo', 'Sh', 'Inhabited', 10),
  ('Madidhoo', 'Sh', 'Industrial', 20),
  ('Madikurehdhoo', 'Sh', 'Uninhabited', 20),
  ('Mairah (Dhiguvelidhoo)', 'Sh', 'Uninhabited', 20),
  ('Maroshi', 'Sh', 'Inhabited', 10),
  ('Mathi Komandoo', 'Sh', 'Uninhabited', 20),
  ('Medhukun''burudhoo', 'Sh', 'Industrial', 20),
  ('Medhurah', 'Sh', 'Uninhabited', 20),
  ('Migoodhoo', 'Sh', 'Uninhabited', 20),
  ('Milandhoo', 'Sh', 'Inhabited', 10),
  ('Naainfaru', 'Sh', 'Uninhabited', 20),
  ('Naainfarufinolhu', 'Sh', 'Resort', 20),
  ('Naalaahuraa', 'Sh', 'Protected', 20),
  ('Nalandhoo', 'Sh', 'Industrial', 20),
  ('Narudhoo', 'Sh', 'Inhabited', 10),
  ('Narurin''budhoo', 'Sh', 'Uninhabited', 20),
  ('Neyo', 'Sh', 'Industrial', 20),
  ('Noomaraa', 'Sh', 'Inhabited', 10),
  ('Raggan''duhuraa', 'Sh', 'Uninhabited', 20),
  ('Vagaru', 'Sh', 'Proposed resort', 20)
on conflict (name, atoll) do nothing;
