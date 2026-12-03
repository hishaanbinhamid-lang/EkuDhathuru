import { createClient } from '@/lib/supabase/server';
import PageTitle from '@/components/PageTitle';
import StatusBadge from '@/components/StatusBadge';
import RefundButton from './RefundButton';
import MessageButton from '@/components/MessageButton';
import { messageCtx } from '@/lib/messages';
import { formatDateTime, formatMVR } from '@/lib/utils';

export default async function RefundsPage() {
  const supabase = createClient();
  const { data: refunds } = await supabase
    .from('refunds')
    .select('*, trip_requests(id, booking_code, seats, status, origin, destination_other, trip_id, cancel_reason, profiles(full_name, contact_number), trips(id, origin, destination, departure_at, price_per_seat, status, cancel_reason), payments(slip_path, status))')
    .order('status')
    .order('created_at', { ascending: false })
    .limit(100);

  const paths = (refunds || []).flatMap((r) => (r.trip_requests?.payments || []).map((p) => p.slip_path));
  const urls = {};
  if (paths.length) {
    const { data } = await supabase.storage.from('slips').createSignedUrls(paths, 3600);
    (data || []).forEach((d) => d.signedUrl && (urls[d.path] = d.signedUrl));
  }

  const { data: settings } = await supabase.from('settings').select('*').single();
  const due = (refunds || []).filter((r) => r.status === 'due');
  const totalDue = due.reduce((a, r) => a + Number(r.amount), 0);

  return (
    <div>
      <PageTitle title="Refunds" subtitle={`${due.length} refund(s) to send · ${formatMVR(totalDue)}`} />
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Traveler</th><th>Trip</th><th>Amount</th><th>Reason</th><th>Slip</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {(refunds || []).length === 0 && <tr><td colSpan={7} className="muted">No refunds.</td></tr>}
            {(refunds || []).map((f) => {
              const r = f.trip_requests;
              const slip = (r?.payments || [])[0];
              return (
                <tr key={f.id}>
                  <td className="font-medium">{r?.profiles?.full_name}<div className="muted text-xs">{r?.profiles?.contact_number} · {r?.booking_code}</div></td>
                  <td>{r?.trips?.destination}<div className="muted text-xs">{formatDateTime(r?.trips?.departure_at)}</div></td>
                  <td className="font-bold">{formatMVR(f.amount)}</td>
                  <td className="max-w-xs text-xs">{f.reason}</td>
                  <td>{slip && urls[slip.slip_path] && <a href={urls[slip.slip_path]} target="_blank" rel="noreferrer" className="text-navy-600 hover:underline dark:text-sea-400">View</a>}</td>
                  <td><StatusBadge status={f.status === 'due' ? 'refund_due' : 'refunded'} />{f.refunded_at && <div className="muted text-xs">{formatDateTime(f.refunded_at)}</div>}</td>
                  <td>
                    <div className="flex flex-col items-start gap-1.5">
                      {f.status === 'due' && <RefundButton refundId={f.id} />}
                      <MessageButton
                        ctx={messageCtx({ request: r, settings, refund: f })}
                        status={f.status === 'due' ? 'refund_due' : 'refunded'}
                      />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="muted mt-3 text-xs">Send the money back by BML transfer, then press “Mark refunded”.</p>
    </div>
  );
}
