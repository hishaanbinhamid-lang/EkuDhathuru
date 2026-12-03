import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import PageTitle from '@/components/PageTitle';
import StatusBadge from '@/components/StatusBadge';
import { formatDateTime, formatMVR, ACTIVE_SEAT_STATUSES } from '@/lib/utils';

export default async function TripsPage({ searchParams }) {
  const supabase = createClient();
  await supabase.rpc('expire_overdue');
  const show = searchParams?.show === 'past' ? 'past' : 'upcoming';
  const nowIso = new Date().toISOString();

  let q = supabase.from('trips').select('*, trip_requests(seats, status)');
  q = show === 'past' ? q.lt('departure_at', nowIso).order('departure_at', { ascending: false }).limit(50) : q.gte('departure_at', nowIso).order('departure_at');
  const { data: trips } = await q;

  return (
    <div>
      <PageTitle title="Trips" subtitle="Arranged trips and their bookings.">
        <Link href="/admin/trips/new" className="btn-primary">+ Arrange trip</Link>
      </PageTitle>
      <div className="mb-4 flex gap-2">
        <Link href="/admin/trips" className={show === 'upcoming' ? 'btn-primary !py-1.5' : 'btn-secondary !py-1.5'}>Upcoming</Link>
        <Link href="/admin/trips?show=past" className={show === 'past' ? 'btn-primary !py-1.5' : 'btn-secondary !py-1.5'}>Past</Link>
      </div>
      {!trips || trips.length === 0 ? (
        <div className="card"><p className="muted">No trips.</p></div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Route</th><th>Departure</th><th>Vessel</th><th>Price/seat</th><th>Booked</th><th>Paid</th><th>Status</th></tr>
            </thead>
            <tbody>
              {trips.map((t) => {
                const reqs = t.trip_requests || [];
                const booked = reqs.filter((r) => ACTIVE_SEAT_STATUSES.includes(r.status) || r.status === 'completed').reduce((a, r) => a + r.seats, 0);
                const paid = reqs.filter((r) => ['confirmed', 'completed'].includes(r.status)).reduce((a, r) => a + r.seats, 0);
                return (
                  <tr key={t.id}>
                    <td><Link href={'/admin/trips/' + t.id} className="font-semibold text-navy-700 hover:underline dark:text-sea-400">{t.origin || 'Nellaidhoo'} → {t.destination}</Link></td>
                    <td className="whitespace-nowrap">{formatDateTime(t.departure_at)}</td>
                    <td>{t.vessel_name}</td>
                    <td>{formatMVR(t.price_per_seat)}</td>
                    <td>{booked} / {t.capacity}</td>
                    <td>{paid}</td>
                    <td><StatusBadge status={t.status} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
