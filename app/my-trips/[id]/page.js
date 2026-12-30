import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSession } from '@/lib/supabase/server';
import StatusBadge from '@/components/StatusBadge';
import SlipUpload from './SlipUpload';
import CancelRequest from './CancelRequest';
import NoCancelNotice from '@/components/NoCancelNotice';
import ShareButton from '@/components/ShareButton';
import { destName, formatDate, formatDateTime, formatMVR, TIME_LABELS } from '@/lib/utils';

export const metadata = { title: 'Trip details — Eku Dhathuru' };

function Row({ label, children }) {
  return (
    <div className="flex justify-between gap-4 border-b border-slate-100 py-2.5 text-sm last:border-0 dark:border-navy-800">
      <span className="muted">{label}</span>
      <span className="text-right font-medium">{children}</span>
    </div>
  );
}

export default async function RequestDetailPage({ params, searchParams }) {
  const { supabase, user } = await getSession();
  await supabase.rpc('expire_overdue');

  const { data: r } = await supabase
    .from('trip_requests')
    .select('*, islands(name), trips(*), payments(*), refunds(*)')
    .eq('id', params.id)
    .eq('user_id', user.id)
    .single();
  if (!r) notFound();

  const { data: settings } = await supabase.from('settings').select('*').single();
  const t = r.trips;
  const total = t ? Number(t.price_per_seat) * r.seats : 0;
  const payments = (r.payments || []).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const lastRejected = payments.find((p) => p.status === 'rejected');
  const refund = (r.refunds || [])[0];
  const canPay = ['payment_due', 'slip_rejected'].includes(r.status) && t && new Date(t.payment_deadline) > new Date();
  // Seats can only be cancelled before the trip is arranged
  const canCancel = r.status === 'waiting';
  const arranged = ['payment_due', 'slip_rejected', 'slip_uploaded', 'confirmed'].includes(r.status);

  return (
    <div className="container-page py-10">
      <div className="mx-auto max-w-3xl space-y-5">
        <Link href="/my-trips" className="text-sm text-navy-600 hover:underline dark:text-sea-400">← My Trips</Link>

        {searchParams?.new === '1' && r.status === 'waiting' && (
          <div className="alert-success">
            Request sent! We'll arrange a vessel when enough people want to travel. Check this page for updates.
          </div>
        )}

        <div className="card">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-sea-600 dark:text-sea-400">
                {r.origin || 'Nellaidhoo'} → · {r.trip_type === 'return' ? 'Return trip' : 'One-way'}
              </p>
              <h1 className="text-3xl">{destName(r)}</h1>
              <p className="muted mt-1 text-sm">Booking code: <strong className="text-slate-800 dark:text-white">{r.booking_code}</strong></p>
            </div>
            <StatusBadge status={r.status} className="text-sm" />
          </div>

          {r.status === 'confirmed' && (
            <div className="alert-success mt-5 text-base">
              ✅ Your seat is confirmed. Please be at <strong>{t?.meeting_point}</strong> before{' '}
              <strong>{formatDateTime(t?.departure_at)}</strong>. Show your booking code <strong>{r.booking_code}</strong>.
            </div>
          )}
          {r.status === 'waiting' && (
            <div className="alert-info mt-5">
              We're collecting requests for this day. When enough people join, we'll arrange the trip and show the price here.
            </div>
          )}
          {r.status === 'waiting' && <NoCancelNotice className="mt-3" />}
          {arranged && <NoCancelNotice arranged className="mt-3" />}
          {r.status === 'slip_uploaded' && (
            <div className="alert-info mt-5">We received your slip and are checking it. Your seat will be confirmed soon.</div>
          )}
          {r.status === 'slip_rejected' && lastRejected && (
            <div className="alert-error mt-5">
              Your slip was not accepted{lastRejected.reject_reason ? ': ' + lastRejected.reject_reason : '.'} Please upload a new slip.
            </div>
          )}
          {r.status === 'cancelled_by_admin' && (
            <div className="alert-error mt-5">
              Sorry, we couldn't arrange this trip{r.cancel_reason ? ': ' + r.cancel_reason : '.'} You have not been charged.{' '}
              <Link href="/request" className="font-semibold underline">Request another day</Link>
            </div>
          )}
          {r.status === 'trip_cancelled' && (
            <div className="alert-error mt-5">This trip was cancelled{t?.cancel_reason ? ': ' + t.cancel_reason : '.'}</div>
          )}
          {r.status === 'expired' && (
            <div className="alert-error mt-5">
              {t ? 'The payment deadline passed, so this seat was released.' : 'No trip was arranged for this date.'}
            </div>
          )}
          {r.status === 'refund_due' && (
            <div className="alert-info mt-5">
              A refund of <strong>{formatMVR(refund?.amount)}</strong> will be sent back to you.
              {t?.status === 'cancelled' && t?.cancel_reason ? ' Trip cancelled: ' + t.cancel_reason : ''}
              {r.cancel_reason && t?.status !== 'cancelled' ? ' Reason: ' + r.cancel_reason : ''}
            </div>
          )}
          {r.status === 'refunded' && (
            <div className="alert-success mt-5">Your refund of {formatMVR(refund?.amount)} has been sent.</div>
          )}
        </div>

        {r.kind === 'fishing' && (
          <div className="rounded-2xl border border-cyan-200 bg-cyan-50 p-4 text-sm dark:border-cyan-500/30 dark:bg-cyan-500/10">
            <p className="font-bold text-navy-800 dark:text-white">Group fishing trip</p>
            <ul className="mt-2 space-y-1 text-slate-700 dark:text-slate-200">
              <li>✓ Fishing gear provided</li>
              <li>✓ Catch shared equally by the group</li>
              <li>✓ Weather cancellations get a full refund</li>
              <li>✓ Children under 2 years cannot join</li>
            </ul>
          </div>
        )}

        {t && (
          <div className="card">
            <div className="mb-2 flex items-center justify-between gap-3">
              <h2 className="text-lg">Trip details</h2>
              {t.status === 'open' && (
                <ShareButton
                  path={'/trips/' + t.id}
                  title={'Trip to ' + t.destination}
                  text={`I'm going from ${t.origin || 'Nellaidhoo'} to ${t.destination} on ${formatDateTime(t.departure_at)}. Join the boat on Eku Dhathuru:`}
                  className="btn-secondary !py-1.5 text-xs"
                />
              )}
            </div>
            <Row label="Vessel">{t.vessel_name}</Row>
            <Row label="Departure">{formatDateTime(t.departure_at)}</Row>
            <Row label="Meeting point">{t.meeting_point}</Row>
            {t.return_at && <Row label="Return">{formatDateTime(t.return_at)}</Row>}
            {t.vessel_contact && r.status === 'confirmed' && <Row label="Vessel contact">{t.vessel_contact}</Row>}
            <Row label="Price per seat">{formatMVR(t.price_per_seat)}</Row>
            <Row label="Seats">{r.seats}{r.infants > 0 ? ` + ${r.infants} infant${r.infants > 1 ? 's' : ''} (free)` : ''}</Row>
            <Row label="Total to pay"><span className="text-lg font-bold text-navy-800 dark:text-white">{formatMVR(total)}</span></Row>
            {t.notes && <p className="muted mt-3 text-sm">{t.notes}</p>}
          </div>
        )}

        {canPay && (
          <div className="card border-2 border-navy-200 dark:border-sea-500/40">
            <h2 className="text-lg">Pay and upload your slip</h2>
            <p className="muted mt-1 text-sm">
              Transfer <strong className="text-slate-800 dark:text-white">{formatMVR(total)}</strong> by BML to the account below,
              then upload the transfer slip.
            </p>
            <div className="mt-4 rounded-xl bg-navy-800 p-4 text-white dark:bg-navy-950">
              <p className="text-xs uppercase tracking-wide text-navy-200">Bank of Maldives (BML)</p>
              <p className="mt-1 text-lg font-semibold">{settings?.bml_account_name}</p>
              <p className="font-mono text-2xl tracking-wider">{settings?.bml_account_number}</p>
              <p className="mt-2 text-sm text-navy-100">Remarks: {r.booking_code}</p>
            </div>
            <p className="mt-3 text-sm font-semibold text-red-600 dark:text-red-400">
              Pay before {formatDateTime(t.payment_deadline)} or the seat will be released.
            </p>
            <SlipUpload requestId={r.id} userId={user.id} deadline={t.payment_deadline} />
          </div>
        )}

        <div className="card">
          <h2 className="mb-2 text-lg">Your request</h2>
          <Row label="Travel date">{formatDate(r.travel_date)}</Row>
          <Row label="Preferred time">{TIME_LABELS[r.preferred_time]}</Row>
          {r.trip_type === 'return' && (
            <>
              <Row label="Return date">{formatDate(r.return_date)}</Row>
              <Row label="Return time">{TIME_LABELS[r.return_time] || 'Any time'}</Row>
            </>
          )}
          <Row label="Seats">{r.seats}</Row>
          <Row label="Infants (free)">{r.infants}</Row>
          {r.note && <Row label="Note">{r.note}</Row>}
          <Row label="Requested on">{formatDateTime(r.created_at)}</Row>
        </div>

        {payments.length > 0 && (
          <div className="card">
            <h2 className="mb-2 text-lg">Payment slips</h2>
            {payments.map((p) => (
              <div key={p.id} className="flex items-center justify-between border-b border-slate-100 py-2.5 text-sm last:border-0 dark:border-navy-800">
                <span>{formatDateTime(p.created_at)} · {formatMVR(p.amount)}</span>
                <StatusBadge status={p.status} />
              </div>
            ))}
          </div>
        )}

        {canCancel && (
          <CancelRequest requestId={r.id} />
        )}
      </div>
    </div>
  );
}
