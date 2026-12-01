-- =====================================================================
-- Eku Dhathuru — Change 003: admin can cancel requests, public trip links
-- Run once in Supabase > SQL Editor AFTER migration_002
-- =====================================================================

-- 1. New status "cancelled_by_admin" with a reason the traveler can see
alter table public.trip_requests add column if not exists cancel_reason text;
alter table public.trip_requests drop constraint if exists trip_requests_status_check;
alter table public.trip_requests add constraint trip_requests_status_check check (status in (
  'waiting', 'payment_due', 'slip_uploaded', 'slip_rejected', 'confirmed',
  'cancelled_by_traveler', 'cancelled_by_admin', 'trip_cancelled', 'refund_due', 'refunded',
  'expired', 'completed'
));

-- 2. Admin cancels one or more requests (e.g. not enough travelers).
--    Unpaid requests are cancelled; paid ones go to the refunds list.
create or replace function public.admin_cancel_requests(p_request_ids uuid[], p_reason text)
returns int language plpgsql security definer set search_path = public as $$
declare
  r record;
  v_paid numeric;
  v_count int := 0;
  v_reason text := nullif(trim(coalesce(p_reason, '')), '');
begin
  if not public.is_admin() then raise exception 'Only the admin can do this'; end if;

  for r in select * from public.trip_requests where id = any(p_request_ids) for update loop
    if r.status in ('waiting', 'payment_due', 'slip_rejected') then
      update public.trip_requests set status = 'cancelled_by_admin', cancel_reason = v_reason where id = r.id;
      v_count := v_count + 1;
    elsif r.status in ('slip_uploaded', 'confirmed') then
      select coalesce(sum(amount), 0) into v_paid from public.payments
       where request_id = r.id and status in ('pending', 'approved');
      update public.payments set status = 'cancelled' where request_id = r.id and status = 'pending';
      insert into public.refunds (request_id, amount, reason)
      values (r.id, v_paid, 'Cancelled by admin' || coalesce(': ' || v_reason, ''));
      update public.trip_requests set status = 'refund_due', cancel_reason = v_reason where id = r.id;
      v_count := v_count + 1;
    end if;
  end loop;

  if v_count = 0 then raise exception 'Nothing to cancel: these requests are already closed'; end if;
  return v_count;
end $$;

-- 3. Public view of one trip for share links (no names or phone numbers)
create or replace function public.get_public_trip(p_trip_id uuid)
returns table (
  id uuid, island_id int, destination text, departure_at timestamptz, return_at timestamptz,
  meeting_point text, price_per_seat numeric, capacity int, seats_taken int,
  payment_deadline timestamptz, status text, notes text
)
language sql stable security definer set search_path = public as $$
  select t.id, t.island_id, t.destination, t.departure_at, t.return_at, t.meeting_point,
         t.price_per_seat, t.capacity,
         coalesce((select sum(r.seats) from public.trip_requests r
                   where r.trip_id = t.id
                     and r.status in ('payment_due', 'slip_uploaded', 'slip_rejected', 'confirmed', 'completed')), 0)::int,
         t.payment_deadline, t.status, t.notes
  from public.trips t
  where t.id = p_trip_id;
$$;

revoke execute on function public.admin_cancel_requests(uuid[], text) from public, anon;
grant execute on function public.admin_cancel_requests(uuid[], text) to authenticated;
grant execute on function public.get_public_trip(uuid) to anon, authenticated;
