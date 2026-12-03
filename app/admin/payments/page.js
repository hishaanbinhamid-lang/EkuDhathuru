import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import PageTitle from '@/components/PageTitle';
import StatusBadge from '@/components/StatusBadge';
import ReviewButtons from './ReviewButtons';
import MessageButton from '@/components/MessageButton';
import { messageCtx } from '@/lib/messages';
import { formatDateTime, formatMVR } from '@/lib/utils';

const SELECT = '*, trip_requests(id, booking_code, seats, status, origin, destination_other, trip_id, cancel_reason, profiles(full_name, contact_number), trips(id, origin, destination, departure_at, price_per_seat, payment_deadline, meeting_point, vessel_name, status, cancel_reason))';

export default async function PaymentsPage() {
  const supabase = createClient();

  const [{ data: pending }, { data: recent }, { data: settings }] = await Promise.all([
    supabase.from('payments').select(SELECT).eq('status', 'pending').order('created_at'),
    supabase.from('payments').select(SELECT).neq('status', 'pending').order('reviewed_at', { ascending: false, nullsFirst: false }).limit(20),
    supabase.from('settings').select('*').single(),
  ]);
  const msg = (p) => messageCtx({ request: p.trip_requests, settings, payment: p });

  const paths = [...(pending || []), ...(recent || [])].map((p) => p.slip_path);
  const urls = {};
  if (paths.length) {
    const { data } = await supabase.storage.from('slips').createSignedUrls(paths, 3600);
    (data || []).forEach((d) => {
      if (d.signedUrl) urls[d.path] = d.signedUrl;
    });
  }

  return (
    <div>
      <PageTitle title="Payment slips" subtitle="Check each BML slip and approve to confirm the seat." />

      {!pending || pending.length === 0 ? (
        <div className="card"><p className="muted">No slips waiting to be checked. 🎉</p></div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {pending.map((p) => {
            const r = p.trip_requests;
            const url = urls[p.slip_path];
            const isPdf = p.slip_path.toLowerCase().endsWith('.pdf');
            return (
              <div key={p.id} className="card space-y-3">
                <div className="flex justify-between gap-3">
                  <div>
                    <p className="text-lg font-bold">{r?.profiles?.full_name}</p>
                    <p className="muted text-sm">{r?.profiles?.contact_number} · {r?.booking_code}</p>
                    <p className="text-sm">
                      <Link href={'/admin/trips/' + r?.trips?.id} className="hover:underline">{r?.trips?.destination}</Link> ·{' '}
                      {formatDateTime(r?.trips?.departure_at)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-extrabold text-navy-800 dark:text-white">{formatMVR(p.amount)}</p>
                    <p className="muted text-xs">{r?.seats} seat(s)</p>
                  </div>
                </div>
                {url ? (
                  isPdf ? (
                    <a href={url} target="_blank" rel="noreferrer" className="btn-secondary w-full">Open PDF slip</a>
                  ) : (
                    <a href={url} target="_blank" rel="noreferrer">
                      <img src={url} alt="Payment slip" className="max-h-96 w-full rounded-xl border border-slate-200 object-contain dark:border-navy-700" />
                    </a>
                  )
                ) : (
                  <p className="alert-error">Slip file could not be loaded.</p>
                )}
                <div className="flex items-center justify-between">
                  <p className="muted text-xs">Uploaded {formatDateTime(p.created_at)}</p>
                  <MessageButton ctx={msg(p)} status="slip_uploaded" />
                </div>
                <ReviewButtons paymentId={p.id} />
              </div>
            );
          })}
        </div>
      )}

      <h2 className="mt-10 text-xl">Recently reviewed</h2>
      <div className="table-wrap mt-3">
        <table className="table">
          <thead><tr><th>Traveler</th><th>Trip</th><th>Amount</th><th>Status</th><th>Reviewed</th><th>Slip</th><th></th></tr></thead>
          <tbody>
            {(recent || []).length === 0 && <tr><td colSpan={7} className="muted">Nothing yet.</td></tr>}
            {(recent || []).map((p) => (
              <tr key={p.id}>
                <td>{p.trip_requests?.profiles?.full_name}<div className="muted text-xs">{p.trip_requests?.booking_code}</div></td>
                <td>{p.trip_requests?.trips?.destination}<div className="muted text-xs">{formatDateTime(p.trip_requests?.trips?.departure_at)}</div></td>
                <td>{formatMVR(p.amount)}</td>
                <td><StatusBadge status={p.status} />{p.reject_reason && <div className="muted text-xs">{p.reject_reason}</div>}</td>
                <td className="whitespace-nowrap">{formatDateTime(p.reviewed_at)}</td>
                <td>{urls[p.slip_path] && <a href={urls[p.slip_path]} target="_blank" rel="noreferrer" className="text-navy-600 hover:underline dark:text-sea-400">View</a>}</td>
                <td><MessageButton ctx={msg(p)} status={p.status === 'approved' ? 'confirmed' : p.status === 'rejected' ? 'slip_rejected' : undefined} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
