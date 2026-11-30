import { createClient } from '@/lib/supabase/server';
import PageTitle from '@/components/PageTitle';
import { formatDateTime } from '@/lib/utils';

export default async function TravelersPage({ searchParams }) {
  const supabase = createClient();
  const q = typeof searchParams?.q === 'string' ? searchParams.q.trim() : '';

  let query = supabase
    .from('profiles')
    .select('*, trip_requests(id, status)')
    .order('created_at', { ascending: false })
    .limit(200);
  if (q) {
    const safe = q.replace(/[,%()]/g, ' ');
    query = query.or(`full_name.ilike.%${safe}%,phone.ilike.%${safe}%,contact_number.ilike.%${safe}%,address.ilike.%${safe}%`);
  }
  const { data: people } = await query;

  return (
    <div>
      <PageTitle title="Travelers" subtitle={`${people?.length || 0} shown`} />
      <form className="mb-4 flex gap-2">
        <input name="q" defaultValue={q} className="input max-w-sm" placeholder="Search name, phone or address" />
        <button className="btn-primary">Search</button>
      </form>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Name</th><th>Login phone</th><th>Contact</th><th>Address</th><th>Requests</th><th>Trips done</th><th>Joined</th></tr></thead>
          <tbody>
            {(people || []).length === 0 && <tr><td colSpan={7} className="muted">No travelers found.</td></tr>}
            {(people || []).map((p) => (
              <tr key={p.id}>
                <td className="font-medium">
                  {p.full_name || <span className="muted">(not set)</span>}
                  {p.role === 'admin' && <span className="ml-2 rounded bg-navy-800 px-1.5 py-0.5 text-[10px] font-bold text-white">ADMIN</span>}
                </td>
                <td>{p.phone ? '+' + p.phone : '—'}</td>
                <td><a href={'tel:' + p.contact_number} className="hover:underline">{p.contact_number}</a></td>
                <td>{p.address}</td>
                <td>{(p.trip_requests || []).length}</td>
                <td>{(p.trip_requests || []).filter((r) => r.status === 'completed').length}</td>
                <td className="whitespace-nowrap">{formatDateTime(p.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
