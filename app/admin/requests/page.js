import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import PageTitle from '@/components/PageTitle';
import StatusBadge from '@/components/StatusBadge';
import MessageButton from '@/components/MessageButton';
import CancelRequests from '@/components/CancelRequests';
import { ctxFromRequest } from '@/lib/messages';
import { destName, formatDate, formatDateTime, TIME_LABELS } from '@/lib/utils';

const FILTERS = {
  active: { label: 'Active', statuses: ['waiting', 'payment_due', 'slip_uploaded', 'slip_rejected', 'confirmed'] },
  waiting: { label: 'Waiting', statuses: ['waiting'] },
  payment_due: { label: 'Payment due', statuses: ['payment_due', 'slip_rejected'] },
  confirmed: { label: 'Confirmed', statuses: ['confirmed'] },
  cancelled: { label: 'Cancelled', statuses: ['cancelled_by_admin', 'cancelled_by_traveler', 'trip_cancelled'] },
  refunds: { label: 'Refunds', statuses: ['refund_due', 'refunded'] },
  closed: { label: 'Expired / completed', statuses: ['expired', 'completed'] },
  all: { label: 'All', statuses: null },
};

const CANCELLABLE = ['waiting', 'payment_due', 'slip_rejected', 'slip_uploaded', 'confirmed'];

export default async function RequestsPage({ searchParams }) {
  const supabase = createClient();
  await supabase.rpc('expire_overdue');
  const key = FILTERS[searchParams?.status] ? searchParams.status : 'active';
  const q = typeof searchParams?.q === 'string' ? searchParams.q.trim().toLowerCase() : '';

  let query = supabase
    .from('trip_requests')
    .select('*, islands(name), profiles(full_name, contact_number, phone), trips(*), payments(status, reject_reason, created_at), refunds(amount, status)')
    .order('updated_at', { ascending: false })
    .limit(300);
  if (FILTERS[key].statuses) query = query.in('status', FILTERS[key].statuses);

  const [{ data }, { data: settings }] = await Promise.all([query, supabase.from('settings').select('*').single()]);

  const rows = (data || []).filter((r) => {
    if (!q) return true;
    const hay = [r.profiles?.full_name, r.profiles?.contact_number, r.profiles?.phone, r.booking_code, destName(r)]
      .join(' ')
      .toLowerCase();
    return hay.includes(q);
  });

  return (
    <div>
      <PageTitle title="Requests" subtitle="Every seat request. Use 💬 Message to copy a ready-made SMS for the traveler." />

      <div className="mb-4 flex flex-wrap gap-2">
        {Object.entries(FILTERS).map(([k, f]) => (
          <Link
            key={k}
            href={`/admin/requests?status=${k}${q ? '&q=' + encodeURIComponent(q) : ''}`}
            className={(key === k ? 'btn-primary' : 'btn-secondary') + ' !py-1.5'}
          >
            {f.label}
          </Link>
        ))}
      </div>

      <form className="mb-4 flex gap-2">
        <input type="hidden" name="status" value={key} />
        <input name="q" defaultValue={q} className="input max-w-sm" placeholder="Search name, phone, booking code, island" />
        <button className="btn-primary">Search</button>
      </form>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Traveler</th>
              <th>Trip</th>
              <th>Seats</th>
              <th>Status</th>
              <th>Updated</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={6} className="muted">No requests here.</td></tr>}
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="font-medium">
                  {r.profiles?.full_name}
                  <div className="muted text-xs">{r.profiles?.contact_number} · {r.booking_code}</div>
                </td>
                <td>
                  {r.origin || 'Nellaidhoo'} → {destName(r)}
                  <div className="muted text-xs">
                    {r.trips?.departure_at ? (
                      <Link href={'/admin/trips/' + r.trip_id} className="hover:underline">{formatDateTime(r.trips.departure_at)}</Link>
                    ) : (
                      <>{formatDate(r.travel_date)} · {TIME_LABELS[r.preferred_time]}</>
                    )}
                  </div>
                </td>
                <td>{r.seats}{r.infants ? ` +${r.infants}👶` : ''}</td>
                <td>
                  <StatusBadge status={r.status} />
                  {r.cancel_reason && <div className="muted mt-1 max-w-[14rem] text-xs">{r.cancel_reason}</div>}
                </td>
                <td className="whitespace-nowrap text-xs">{formatDateTime(r.updated_at)}</td>
                <td>
                  <div className="flex flex-col items-start gap-2">
                    <MessageButton ctx={ctxFromRequest(r, settings)} />
                    {CANCELLABLE.includes(r.status) && (
                      <CancelRequests
                        ids={[r.id]}
                        small
                        paidCount={['slip_uploaded', 'confirmed'].includes(r.status) ? 1 : 0}
                      />
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
