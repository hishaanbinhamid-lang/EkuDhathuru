import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import PageTitle from '@/components/PageTitle';
import StatusBadge from '@/components/StatusBadge';
import { formatDateTime, ACTIVE_SEAT_STATUSES } from '@/lib/utils';

async function count(supabase, table, filter) {
  let q = supabase.from(table).select('id', { count: 'exact', head: true });
  q = filter(q);
  const { count } = await q;
  return count || 0;
}

export default async function AdminDashboard() {
  const supabase = createClient();
  await supabase.rpc('expire_overdue');
  const nowIso = new Date().toISOString();

  const [pendingAccounts, waiting, paymentDue, slips, refunds, travelers] = await Promise.all([
    count(supabase, 'profiles', (q) => q.eq('status', 'pending')),
    count(supabase, 'trip_requests', (q) => q.eq('status', 'waiting')),
    count(supabase, 'trip_requests', (q) => q.in('status', ['payment_due', 'slip_rejected'])),
    count(supabase, 'payments', (q) => q.eq('status', 'pending')),
    count(supabase, 'refunds', (q) => q.eq('status', 'due')),
    count(supabase, 'profiles', (q) => q),
  ]);

  const { data: upcoming } = await supabase
    .from('trips')
    .select('id, destination, departure_at, capacity, status, trip_requests(seats, status)')
    .eq('status', 'open')
    .gte('departure_at', nowIso)
    .order('departure_at')
    .limit(6);

  const cards = [
    { label: 'Accounts to approve', value: pendingAccounts, href: '/admin/travelers?tab=pending', highlight: pendingAccounts > 0 },
    { label: 'Waiting requests', value: waiting, href: '/admin/demand' },
    { label: 'Payment due', value: paymentDue, href: '/admin/trips' },
    { label: 'Slips to check', value: slips, href: '/admin/payments', highlight: slips > 0 },
    { label: 'Refunds due', value: refunds, href: '/admin/refunds', highlight: refunds > 0 },
    { label: 'Upcoming trips', value: upcoming?.length || 0, href: '/admin/trips' },
    { label: 'Travelers', value: travelers, href: '/admin/travelers?tab=all' },
  ];

  return (
    <div>
      <PageTitle title="Dashboard" subtitle="Overview of Eku Dhathuru">
        <Link href="/admin/trips/new" className="btn-primary">+ Arrange trip</Link>
      </PageTitle>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-7">
        {cards.map((c) => (
          <Link
            key={c.label}
            href={c.href}
            className={
              'card transition hover:border-navy-300 dark:hover:border-sea-500 ' +
              (c.highlight ? '!border-orange-300 !bg-orange-50 dark:!border-orange-500/40 dark:!bg-orange-500/10' : '')
            }
          >
            <p className="text-3xl font-extrabold text-navy-800 dark:text-white">{c.value}</p>
            <p className="muted mt-1 text-sm">{c.label}</p>
          </Link>
        ))}
      </div>

      <h2 className="mt-10 text-xl">Upcoming trips</h2>
      {upcoming && upcoming.length > 0 ? (
        <div className="table-wrap mt-3">
          <table className="table">
            <thead>
              <tr>
                <th>Destination</th>
                <th>Departure</th>
                <th>Seats booked</th>
                <th>Confirmed</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {upcoming.map((t) => {
                const active = (t.trip_requests || []).filter((r) => ACTIVE_SEAT_STATUSES.includes(r.status));
                const booked = active.reduce((a, r) => a + r.seats, 0);
                const confirmed = active.filter((r) => r.status === 'confirmed').reduce((a, r) => a + r.seats, 0);
                return (
                  <tr key={t.id}>
                    <td><Link href={'/admin/trips/' + t.id} className="font-semibold text-navy-700 hover:underline dark:text-sea-400">{t.destination}</Link></td>
                    <td>{formatDateTime(t.departure_at)}</td>
                    <td>{booked} / {t.capacity}</td>
                    <td>{confirmed}</td>
                    <td><StatusBadge status={t.status} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card mt-3"><p className="muted">No upcoming trips.</p></div>
      )}
    </div>
  );
}
