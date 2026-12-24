import Link from 'next/link';
import { getSession } from '@/lib/supabase/server';
import HeroBanner from '@/components/HeroBanner';
import ShareButton from '@/components/ShareButton';
import SponsorBanner from '@/components/SponsorBanner';
import { formatDate, formatDateTime, formatMVR } from '@/lib/utils';

const STEPS = [
  { n: 1, title: 'Request a seat', text: 'Tell us where you are going (from Nellaidhoo, Naivaadhoo, Kurinbi or Kulhudhuffushi) and on which day.' },
  { n: 2, title: 'We arrange the trip', text: 'When enough people want to travel, we book a local vessel.' },
  { n: 3, title: 'Pay by BML transfer', text: 'See the trip details and your share of the cost, then upload the slip.' },
  { n: 4, title: 'Seat confirmed', text: 'Once the slip is checked, your seat is confirmed. Travel together!' },
];

export default async function HomePage() {
  const { supabase, user } = await getSession();
  const [{ data: trips }, { data: demand }] = await Promise.all([
    supabase.rpc('get_open_trips'),
    supabase.rpc('get_public_demand'),
  ]);

  return (
    <>
      <HeroBanner loggedIn={!!user} />

      {/* Open trips */}
      <section className="container-page mt-12">
        <h2 className="text-2xl">Arranged trips</h2>
        <p className="muted mt-1">Trips we have booked. Want to join one? Send a request for the same day.</p>
        {trips && trips.length > 0 ? (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {trips.map((t) => {
              const left = Math.max(t.capacity - t.seats_taken, 0);
              const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Indian/Maldives' }).format(new Date(t.departure_at));
              const href = `/request?origin=${encodeURIComponent(t.origin || 'Nellaidhoo')}&${t.island_id ? 'island=' + t.island_id : 'other=' + encodeURIComponent(t.destination)}&date=${date}`;
              return (
                <div key={t.id} className="card flex flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-sea-600 dark:text-sea-400">{t.origin || 'Nellaidhoo'} →</p>
                      <h3 className="text-xl">
                        <Link href={'/trips/' + t.id} className="hover:underline">{t.destination}</Link>
                      </h3>
                    </div>
                    <span className="rounded-full bg-navy-50 px-2.5 py-1 text-xs font-semibold text-navy-700 dark:bg-navy-800 dark:text-navy-100">
                      {left} {left === 1 ? 'seat' : 'seats'} left
                    </span>
                  </div>
                  <p className="mt-3 text-sm">{formatDateTime(t.departure_at)}</p>
                  {t.return_at && <p className="muted text-sm">Return: {formatDateTime(t.return_at)}</p>}
                  <p className="mt-3 text-lg font-bold text-navy-800 dark:text-white">
                    {formatMVR(t.price_per_seat)} <span className="text-sm font-normal muted">per seat</span>
                  </p>
                  <div className="mt-4 flex gap-2">
                    {left > 0 && (
                      <Link href={href} className="btn-primary flex-1">
                        Request to join
                      </Link>
                    )}
                    <ShareButton
                      path={'/trips/' + t.id}
                      title={'Trip to ' + t.destination}
                      text={`Boat from ${t.origin || 'Nellaidhoo'} to ${t.destination} on ${formatDateTime(t.departure_at)}. Join on Eku Dhathuru:`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="card mt-5 text-center">
            <p className="muted">No trips arranged right now. Send a request and we'll arrange one when enough people join.</p>
          </div>
        )}
      </section>

      <SponsorBanner />

      {/* Demand */}
      <section className="container-page mt-12">
        <h2 className="text-2xl">Who wants to travel</h2>
        <p className="muted mt-1">The more people request the same day, the sooner we can arrange a vessel.</p>
        {demand && demand.length > 0 ? (
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {demand.slice(0, 9).map((d, i) => {
              const href = `/request?origin=${encodeURIComponent(d.origin || 'Nellaidhoo')}&${d.island_id ? 'island=' + d.island_id : 'other=' + encodeURIComponent(d.destination)}&date=${d.travel_date}`;
              return (
                <Link key={i} href={href} className="card flex items-center gap-4 transition hover:border-navy-300 dark:hover:border-sea-500">
                  <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-navy-800 text-white dark:bg-sea-500 dark:text-navy-950">
                    <span className="text-xl font-extrabold leading-none">{d.seats}</span>
                    <span className="text-[10px] uppercase">{d.seats === 1 ? 'seat' : 'seats'}</span>
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-navy-800 dark:text-white">{d.destination}</p>
                    <p className="truncate text-xs muted">from {d.origin || 'Nellaidhoo'}</p>
                    <p className="muted text-sm">{formatDate(d.travel_date)}</p>
                    <p className="text-xs font-medium text-sea-600 dark:text-sea-400">Join this trip →</p>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="card mt-5 text-center">
            <p className="muted">No requests yet. Be the first!</p>
          </div>
        )}
      </section>

      {/* How it works */}
      <section className="container-page mt-12">
        <h2 className="text-2xl">How it works</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s) => (
            <div key={s.n} className="card">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-navy-800 font-bold text-white dark:bg-sea-500 dark:text-navy-950">
                {s.n}
              </span>
              <h3 className="mt-3 text-lg">{s.title}</h3>
              <p className="muted mt-1 text-sm">{s.text}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
