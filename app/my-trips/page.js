import Link from 'next/link';
import { getSession } from '@/lib/supabase/server';
import StatusBadge from '@/components/StatusBadge';
import PageTitle from '@/components/PageTitle';
import ApprovalNotice from '@/components/ApprovalNotice';
import TelegramConnect from '@/components/TelegramConnect';
import { destName, formatDate, formatDateTime, formatMVR, TIME_LABELS } from '@/lib/utils';

export const metadata = { title: 'My Trips — Eku Dhathuru' };

const ACTION = {
  payment_due: 'Pay and upload your slip',
  slip_rejected: 'Upload a new slip',
};

export default async function MyTripsPage({ searchParams }) {
  const { supabase, user, profile } = await getSession();
  await supabase.rpc('expire_overdue');

  const { data: requests } = await supabase
    .from('trip_requests')
    .select('*, islands(name), trips(destination, departure_at, price_per_seat, status)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });
  const approved = profile?.status === 'approved';
  const { data: tg } = await supabase.from('settings').select('telegram_connected, telegram_bot_username').single();
  let contact = null;
  if (!approved) {
    const { data: s } = await supabase.from('settings').select('contact_number').single();
    contact = s?.contact_number;
  }

  return (
    <div className="container-page py-10">
      <PageTitle title="My Trips" subtitle="All your seat requests and their status.">
        {approved && <Link href="/request" className="btn-primary">+ New request</Link>}
      </PageTitle>

      {searchParams?.welcome === '1' && (
        <div className="alert-success mb-4">Welcome, {profile?.full_name}! Your account has been created.</div>
      )}
      {tg?.telegram_connected && !profile?.telegram_chat_id && (
        <div className="mb-6">
          <TelegramConnect variant="banner" connected={false} botUsername={tg.telegram_bot_username} />
        </div>
      )}
      {!approved && (
        <div className="mb-6">
          <ApprovalNotice status={profile?.status} contact={contact} />
        </div>
      )}

      {!requests || requests.length === 0 ? (
        <div className="card text-center">
          <p className="muted">You have no requests yet.</p>
          {approved && <Link href="/request" className="btn-primary mt-4">Request a seat</Link>}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {requests.map((r) => (
            <Link
              key={r.id}
              href={'/my-trips/' + r.id}
              className="card block transition hover:border-navy-300 dark:hover:border-sea-500"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-sea-600 dark:text-sea-400">
                    {r.origin || 'Nellaidhoo'} → · {r.trip_type === 'return' ? '↔ Return' : 'One-way'}
                  </p>
                  <h2 className="truncate text-xl">{destName(r)}</h2>
                </div>
                <StatusBadge status={r.status} />
              </div>
              <div className="mt-3 space-y-1 text-sm">
                {r.trips?.departure_at ? (
                  <p>Departure: <strong>{formatDateTime(r.trips.departure_at)}</strong></p>
                ) : (
                  <p>
                    {formatDate(r.travel_date)} · {TIME_LABELS[r.preferred_time]}
                  </p>
                )}
                <p className="muted">
                  {r.seats} {r.seats === 1 ? 'seat' : 'seats'}
                  {r.infants > 0 ? ` + ${r.infants} infant${r.infants > 1 ? 's' : ''}` : ''} · {r.booking_code}
                </p>
                {r.trips?.price_per_seat && ['payment_due', 'slip_rejected', 'slip_uploaded', 'confirmed'].includes(r.status) && (
                  <p className="font-semibold">Total: {formatMVR(r.trips.price_per_seat * r.seats)}</p>
                )}
              </div>
              {ACTION[r.status] && (
                <p className="mt-3 rounded-lg bg-sky-50 px-3 py-2 text-sm font-semibold text-sky-800 dark:bg-sky-500/10 dark:text-sky-300">
                  {ACTION[r.status]} →
                </p>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
