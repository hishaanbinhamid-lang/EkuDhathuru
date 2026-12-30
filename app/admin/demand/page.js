import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import PageTitle from '@/components/PageTitle';
import MessageButton from '@/components/MessageButton';
import CancelRequests from '@/components/CancelRequests';
import { ctxFromRequest } from '@/lib/messages';
import { destName, formatDate, TIME_LABELS } from '@/lib/utils';

const FILTERS = [['', 'All'], ['travel', 'Travel'], ['fishing', 'Fishing']];

export default async function DemandPage({ searchParams }) {
  const filter = ['travel', 'fishing'].includes(searchParams?.kind) ? searchParams.kind : '';
  const supabase = createClient();
  await supabase.rpc('expire_overdue');

  const { data: settings } = await supabase.from('settings').select('*').single();
  const { data: requests } = await supabase
    .from('trip_requests')
    .select('*, islands(name), profiles(full_name, contact_number, address)')
    .eq('status', 'waiting')
    .order('travel_date')
    .order('created_at');

  const groups = {};
  (requests || []).filter((r) => !filter || (r.kind || 'travel') === filter).forEach((r) => {
    const dest = destName(r);
    const origin = r.origin || 'Nellaidhoo';
    const key = r.travel_date + '|' + origin.toLowerCase() + '|' + dest.toLowerCase();
    if (!groups[key]) groups[key] = { fishing: r.kind === 'fishing', origin, dest, date: r.travel_date, islandId: r.island_id, items: [], seats: 0, infants: 0 };
    groups[key].items.push(r);
    groups[key].seats += r.seats;
    groups[key].infants += r.infants;
  });
  const list = Object.values(groups).sort((a, b) => a.date.localeCompare(b.date) || b.seats - a.seats);

  return (
    <div>
      <PageTitle title="Demand board" subtitle="Waiting requests grouped by route and date." />
      <div className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map(([k, label]) => (
          <Link
            key={label}
            href={k ? '/admin/demand?kind=' + k : '/admin/demand'}
            className={
              'rounded-full border px-4 py-1.5 text-sm font-semibold ' +
              (filter === k
                ? 'border-navy-800 bg-navy-800 text-white dark:border-sea-500 dark:bg-sea-500 dark:text-navy-950'
                : 'border-slate-300 dark:border-navy-600')
            }
          >
            {label}
          </Link>
        ))}
      </div>
      {list.length === 0 ? (
        <div className="card"><p className="muted">No waiting requests.</p></div>
      ) : (
        <div className="space-y-5">
          {list.map((g) => {
            const params = new URLSearchParams({ origin: g.origin, dest: g.dest, date: g.date });
            if (g.islandId) params.set('island', String(g.islandId));
            const timeCounts = {};
            g.items.forEach((r) => (timeCounts[r.preferred_time] = (timeCounts[r.preferred_time] || 0) + r.seats));
            return (
              <div key={g.origin + g.dest + g.date} className="card">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-sea-600 dark:text-sea-400">
                      {g.fishing && <span className="mr-2 rounded-full bg-cyan-700 px-2 py-0.5 text-white">Fishing</span>}
                      From {g.origin}
                    </p>
                    <h2 className="text-xl">{g.fishing ? `Fishing trip from ${g.origin}` : `${g.origin} → ${g.dest}`}</h2>
                    <p className="muted text-sm">{formatDate(g.date)}</p>
                    <p className="mt-1 text-xs muted">
                      {Object.entries(timeCounts).map(([k, v]) => `${TIME_LABELS[k]}: ${v}`).join(' · ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className="text-3xl font-extrabold text-navy-800 dark:text-white">{g.seats}</p>
                      <p className="muted text-xs">{g.fishing ? 'people' : 'seats'}{g.infants ? ` + ${g.infants} infants` : ''} · {g.items.length} requests</p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <Link href={'/admin/trips/new?' + params.toString()} className="btn-primary">{g.fishing ? 'Arrange fishing trip' : 'Arrange trip'}</Link>
                      <CancelRequests ids={g.items.map((r) => r.id)} label="Cancel all" small />
                    </div>
                  </div>
                </div>
                <div className="table-wrap mt-4">
                  <table className="table">
                    <thead>
                      <tr><th>Name</th><th>Contact</th><th>Seats</th><th>Time</th><th>Type</th><th>Note</th><th></th></tr>
                    </thead>
                    <tbody>
                      {g.items.map((r) => (
                        <tr key={r.id}>
                          <td className="font-medium">{r.profiles?.full_name || '—'}<div className="muted text-xs">{r.booking_code}</div></td>
                          <td><a href={'tel:' + r.profiles?.contact_number} className="hover:underline">{r.profiles?.contact_number}</a></td>
                          <td>{r.seats}{r.infants ? ` +${r.infants}👶` : ''}</td>
                          <td>{TIME_LABELS[r.preferred_time]}</td>
                          <td>{r.kind === 'fishing' ? 'Fishing' : r.trip_type === 'return' ? `Return ${formatDate(r.return_date)}` : 'One-way'}</td>
                          <td className="max-w-xs text-xs">{r.note || ''}</td>
                          <td>
                            <div className="flex flex-col items-start gap-1.5">
                              <MessageButton ctx={ctxFromRequest(r, settings)} />
                              <CancelRequests ids={[r.id]} small />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
