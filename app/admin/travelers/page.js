import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import PageTitle from '@/components/PageTitle';
import StatusBadge from '@/components/StatusBadge';
import TravelerActions from './TravelerActions';
import MessageButton from '@/components/MessageButton';
import { messageCtx } from '@/lib/messages';
import { formatDateTime } from '@/lib/utils';

const TABS = [
  { key: 'pending', label: 'Waiting for approval' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Not approved' },
  { key: 'all', label: 'All' },
];

export default async function TravelersPage({ searchParams }) {
  const supabase = createClient();
  const q = typeof searchParams?.q === 'string' ? searchParams.q.trim() : '';
  const tab = TABS.some((t) => t.key === searchParams?.tab) ? searchParams.tab : 'pending';

  const { count: pendingCount } = await supabase
    .from('profiles')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'pending');

  let query = supabase
    .from('profiles')
    .select('*, trip_requests(id, status)')
    .order('created_at', { ascending: false })
    .limit(200);
  if (tab !== 'all') query = query.eq('status', tab);
  if (q) {
    const safe = q.replace(/[,%()]/g, ' ');
    query = query.or(`full_name.ilike.%${safe}%,phone.ilike.%${safe}%,contact_number.ilike.%${safe}%,address.ilike.%${safe}%`);
  }
  const [{ data: people }, { data: settings }] = await Promise.all([query, supabase.from('settings').select('*').single()]);

  return (
    <div>
      <PageTitle title="Travelers" subtitle="Approve new accounts so they can request seats." />

      <div className="mb-4 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/admin/travelers?tab=${t.key}${q ? '&q=' + encodeURIComponent(q) : ''}`}
            className={(tab === t.key ? 'btn-primary' : 'btn-secondary') + ' !py-1.5'}
          >
            {t.label}
            {t.key === 'pending' && pendingCount > 0 && (
              <span className="rounded-full bg-orange-500 px-2 text-xs text-white">{pendingCount}</span>
            )}
          </Link>
        ))}
      </div>

      <form className="mb-4 flex gap-2">
        <input type="hidden" name="tab" value={tab} />
        <input name="q" defaultValue={q} className="input max-w-sm" placeholder="Search name, phone or address" />
        <button className="btn-primary">Search</button>
      </form>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Login phone</th>
              <th>Contact</th>
              <th>Address</th>
              <th>Requests</th>
              <th>Registered</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {(people || []).length === 0 && (
              <tr><td colSpan={8} className="muted">No travelers here.</td></tr>
            )}
            {(people || []).map((p) => (
              <tr key={p.id}>
                <td className="font-medium">
                  {p.full_name || <span className="muted">(not set)</span>}
                  {p.role === 'admin' && <span className="ml-2 rounded bg-navy-800 px-1.5 py-0.5 text-[10px] font-bold text-white">ADMIN</span>}
                  {p.email && <div className="muted text-xs">{p.email}</div>}
                </td>
                <td className="whitespace-nowrap">{p.phone ? '+' + p.phone : '—'}</td>
                <td><a href={'tel:' + p.contact_number} className="hover:underline">{p.contact_number}</a></td>
                <td>{p.address}</td>
                <td>{(p.trip_requests || []).length}</td>
                <td className="whitespace-nowrap">{formatDateTime(p.created_at)}</td>
                <td><StatusBadge status={'account_' + p.status} /></td>
                <td>
                  {p.role !== 'admin' && (
                    <div className="flex flex-col items-start gap-2">
                      <TravelerActions id={p.id} status={p.status} name={p.full_name} />
                      <MessageButton
                        ctx={messageCtx({ profile: p, settings })}
                        status={'account_' + p.status}
                        statuses={['account_pending', 'account_approved', 'account_rejected']}
                      />
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
