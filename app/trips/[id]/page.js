import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import ShareButton from '@/components/ShareButton';
import StatusBadge from '@/components/StatusBadge';
import { formatDateTime, formatMVR } from '@/lib/utils';

async function getTrip(id) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await createClient().rpc('get_public_trip', { p_trip_id: id });
  return data?.[0] || null;
}

export async function generateMetadata({ params }) {
  const t = await getTrip(params.id);
  if (!t) return { title: 'Trip not found — Eku Dhathuru' };
  const title = `${t.origin || 'Nellaidhoo'} → ${t.destination} · ${formatDateTime(t.departure_at)}`;
  const description = `Shared boat trip. ${formatMVR(t.price_per_seat)} per seat, ${Math.max(t.capacity - t.seats_taken, 0)} seats left. Join on Eku Dhathuru.`;
  return { title: title + ' — Eku Dhathuru', description, openGraph: { title, description, images: ['/hero.png'] } };
}

export default async function PublicTripPage({ params }) {
  const t = await getTrip(params.id);
  if (!t) notFound();

  const left = Math.max(t.capacity - t.seats_taken, 0);
  const open = t.status === 'open' && new Date(t.departure_at) > new Date();
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Indian/Maldives' }).format(new Date(t.departure_at));
  const joinHref = `/request?origin=${encodeURIComponent(t.origin || 'Nellaidhoo')}&${t.island_id ? 'island=' + t.island_id : 'other=' + encodeURIComponent(t.destination)}&date=${date}`;
  const shareText = `Boat from ${t.origin || 'Nellaidhoo'} to ${t.destination} on ${formatDateTime(t.departure_at)}. Join on Eku Dhathuru:`;

  return (
    <div className="container-page py-10">
      <div className="mx-auto max-w-xl space-y-5">
        <div className="card overflow-hidden !p-0">
          <div className="bg-navy-800 p-6 text-white dark:bg-navy-950">
            <p className="text-xs font-semibold uppercase tracking-widest text-sea-400">Shared boat trip</p>
            <h1 className="mt-1 text-3xl !text-white">{t.origin || 'Nellaidhoo'} → {t.destination}</h1>
            <p className="mt-2 text-navy-100">{formatDateTime(t.departure_at)}</p>
            {t.return_at && <p className="text-sm text-navy-200">Return: {formatDateTime(t.return_at)}</p>}
          </div>
          <div className="space-y-3 p-6">
            <div className="flex items-center justify-between">
              <span className="muted text-sm">Status</span>
              {open ? (
                <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
                  {left > 0 ? `${left} ${left === 1 ? 'seat' : 'seats'} left` : 'Full'}
                </span>
              ) : (
                <StatusBadge status={t.status === 'open' ? 'completed' : t.status} />
              )}
            </div>
            <div className="flex items-center justify-between">
              <span className="muted text-sm">Price per seat</span>
              <span className="text-xl font-bold text-navy-800 dark:text-white">{formatMVR(t.price_per_seat)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="muted text-sm">Meeting point</span>
              <span className="font-medium">{t.meeting_point}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="muted text-sm">Children</span>
              <span className="text-sm">Under 1 year free</span>
            </div>
            {t.notes && <p className="muted border-t border-slate-100 pt-3 text-sm dark:border-navy-800">{t.notes}</p>}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {open && left > 0 && (
            <Link href={joinHref} className="btn-primary flex-1 py-3 text-base">Request to join</Link>
          )}
          <ShareButton path={'/trips/' + t.id} title={'Trip to ' + t.destination} text={shareText} className="btn-secondary py-3" />
        </div>
        {!open && (
          <p className="muted text-center text-sm">
            This trip is no longer taking bookings. <Link href="/request" className="font-semibold underline">Request a seat</Link> for another day.
          </p>
        )}
        <p className="muted text-center text-xs">
          New to Eku Dhathuru? <Link href="/register" className="underline">Create an account</Link> — we approve new accounts before booking.
        </p>
      </div>
    </div>
  );
}
