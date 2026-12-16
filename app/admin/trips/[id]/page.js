import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import StatusBadge from '@/components/StatusBadge';
import TripActions from './TripActions';
import AnnounceSeats from './AnnounceSeats';
import RemoveButton from './RemoveButton';
import MessageButton from '@/components/MessageButton';
import ShareButton from '@/components/ShareButton';
import { ctxFromRequest } from '@/lib/messages';
import { destName, formatDate, formatDateTime, formatMVR, ACTIVE_SEAT_STATUSES, TIME_LABELS } from '@/lib/utils';

export default async function AdminTripPage({ params }) {
  const supabase = createClient();
  await supabase.rpc('expire_overdue');

  const { data: t } = await supabase
    .from('trips')
    .select('*, vessels(*), trip_requests(*, profiles(full_name, address, contact_number, phone), payments(status, reject_reason, created_at), refunds(amount, status))')
    .eq('id', params.id)
    .single();
  if (!t) notFound();
  const { data: settings } = await supabase.from('settings').select('*').single();
  const msg = (r) => ctxFromRequest({ ...r, trips: t }, settings);

  const reqs = (t.trip_requests || []).sort((a, b) => a.created_at.localeCompare(b.created_at));
  const active = reqs.filter((r) => ACTIVE_SEAT_STATUSES.includes(r.status) || r.status === 'completed');
  const booked = active.reduce((a, r) => a + r.seats, 0);
  const confirmedReqs = reqs.filter((r) => ['confirmed', 'completed'].includes(r.status));
  const confirmedSeats = confirmedReqs.reduce((a, r) => a + r.seats, 0);
  const confirmedInfants = confirmedReqs.reduce((a, r) => a + r.infants, 0);
  const others = reqs.filter((r) => !active.includes(r));
  const left = Math.max(t.capacity - booked, 0);
  const canAnnounce = t.status === 'open' && left > 0 && new Date(t.departure_at) > new Date();

  let waiting = [];
  if (t.status === 'open') {
    let q = supabase.from('trip_requests').select('*, islands(name), profiles(full_name)').eq('status', 'waiting').order('travel_date');
    q = q.eq('origin', t.origin || 'Nellaidhoo');
    q = t.island_id ? q.eq('island_id', t.island_id) : q.ilike('destination_other', t.destination);
    const { data } = await q;
    waiting = data || [];
  }

  const passengers = confirmedReqs.map((r) => ({
    code: r.booking_code,
    name: r.profiles?.full_name || '',
    address: r.profiles?.address || '',
    contact: r.profiles?.contact_number || '',
    seats: r.seats,
    infants: r.infants,
  }));

  return (
    <div className="space-y-6">
      <Link href="/admin/trips" className="no-print text-sm text-navy-600 hover:underline dark:text-sea-400">← Trips</Link>

      <div className="card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-sea-600 dark:text-sea-400">{t.origin || 'Nellaidhoo'} →</p>
            <h1 className="text-3xl">{t.destination}</h1>
            <p className="mt-1">{formatDateTime(t.departure_at)} · {t.meeting_point}</p>
            {t.return_at && <p className="muted text-sm">Return: {formatDateTime(t.return_at)}</p>}
            <p className="muted text-sm">Vessel: {t.vessel_name}{t.vessel_contact ? ' · ' + t.vessel_contact : ''}</p>
          </div>
          <div className="no-print flex flex-col items-end gap-2">
            <StatusBadge status={t.status} className="text-sm" />
            <ShareButton
              path={'/trips/' + t.id}
              title={'Trip to ' + t.destination}
              text={`Boat from ${t.origin || 'Nellaidhoo'} to ${t.destination} on ${formatDateTime(t.departure_at)}. Join on Eku Dhathuru:`}
            />
          </div>
        </div>
        {t.cancel_reason && <div className="alert-error mt-4">Cancelled: {t.cancel_reason}</div>}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            ['Price / seat', formatMVR(t.price_per_seat)],
            ['Booked', `${booked} / ${t.capacity}`],
            ['Confirmed seats', confirmedSeats + (confirmedInfants ? ` + ${confirmedInfants} inf.` : '')],
            ['Collected', formatMVR(confirmedSeats * t.price_per_seat)],
            ['Pay by', formatDateTime(t.payment_deadline)],
          ].map(([k, v]) => (
            <div key={k} className="rounded-xl bg-slate-50 p-3 dark:bg-navy-950">
              <p className="muted text-xs">{k}</p>
              <p className="font-bold">{v}</p>
            </div>
          ))}
        </div>
        <p className="muted mt-3 text-xs">Vessel cost {formatMVR(t.vessel_cost)} + service fee {formatMVR(t.service_fee)}</p>
      </div>

      {t.vessels && (
        <div className="card">
          <h2 className="mb-3 text-lg">Vessel & captain</h2>
          <div className="grid gap-3 text-sm sm:grid-cols-3">
            <div><p className="muted text-xs">Vessel</p><p className="font-semibold">{t.vessels.vessel_name} · {t.vessels.seats} seats</p></div>
            <div>
              <p className="muted text-xs">Captain</p>
              <p className="font-semibold">{t.vessels.captain_name}</p>
              <a href={'tel:' + t.vessels.captain_contact} className="text-navy-600 hover:underline dark:text-sea-400">{t.vessels.captain_contact}</a>
            </div>
            <div>
              <p className="muted text-xs">Pay the captain (vessel cost {formatMVR(t.vessel_cost)})</p>
              <p className="font-semibold">{t.vessels.account_name || '—'}</p>
              <p className="font-mono">{t.vessels.account_number || '—'}</p>
            </div>
          </div>
        </div>
      )}

      {canAnnounce && (
        <AnnounceSeats tripId={t.id} left={left} announcedAt={t.announced_at} announcedTo={t.announced_to} />
      )}

      <TripActions trip={t} waiting={waiting} passengers={passengers} />

      <div>
        <h2 className="mb-3 text-xl">Travelers on this trip</h2>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>#</th><th>Name</th><th>Address</th><th>Contact</th><th>Seats</th><th>Amount</th><th>Status</th><th className="no-print"></th></tr>
            </thead>
            <tbody>
              {active.length === 0 && (
                <tr><td colSpan={8} className="muted">No travelers yet.</td></tr>
              )}
              {active.map((r, i) => (
                <tr key={r.id}>
                  <td>{i + 1}</td>
                  <td className="font-medium">{r.profiles?.full_name}<div className="muted text-xs">{r.booking_code}</div></td>
                  <td>{r.profiles?.address}</td>
                  <td><a href={'tel:' + r.profiles?.contact_number} className="hover:underline">{r.profiles?.contact_number}</a></td>
                  <td>{r.seats}{r.infants ? ` + ${r.infants}👶` : ''}</td>
                  <td>{formatMVR(r.seats * t.price_per_seat)}</td>
                  <td><StatusBadge status={r.status} /></td>
                  <td className="no-print">
                    <div className="flex flex-col items-start gap-1.5">
                      <MessageButton ctx={msg(r)} />
                      {['payment_due', 'slip_rejected'].includes(r.status) && t.status === 'open' && (
                        <RemoveButton requestId={r.id} />
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {others.length > 0 && (
        <div className="no-print">
          <h2 className="mb-3 text-xl">Cancelled / expired / refunds</h2>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Name</th><th>Contact</th><th>Seats</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {others.map((r) => (
                  <tr key={r.id}>
                    <td>{r.profiles?.full_name}<div className="muted text-xs">{r.booking_code}</div></td>
                    <td>{r.profiles?.contact_number}</td>
                    <td>{r.seats}</td>
                    <td><StatusBadge status={r.status} /></td>
                    <td><MessageButton ctx={msg(r)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {t.status === 'open' && waiting.length > 0 && (
        <p className="no-print muted text-sm">
          {waiting.length} more waiting request(s) for {t.destination}. Use “Add waiting requests” above. Dates:{' '}
          {[...new Set(waiting.map((w) => formatDate(w.travel_date)))].join(', ')} ({waiting.map((w) => TIME_LABELS[w.preferred_time]).slice(0, 3).join(', ')}…)
        </p>
      )}
    </div>
  );
}
