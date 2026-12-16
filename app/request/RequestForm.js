'use client';

import NoCancelNotice from '@/components/NoCancelNotice';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import IslandPicker from '@/components/IslandPicker';
import { TIME_LABELS, todayMV, errorMessage, HOME_ORIGIN, DEFAULT_ORIGINS } from '@/lib/utils';

function TimeSelect({ id, value, onChange }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {Object.entries(TIME_LABELS).map(([k, label]) => (
        <label
          key={k}
          className={
            'cursor-pointer rounded-xl border px-3 py-2.5 text-center text-sm font-medium transition ' +
            (value === k
              ? 'border-navy-700 bg-navy-800 text-white dark:border-sea-500 dark:bg-sea-500 dark:text-navy-950'
              : 'border-slate-300 hover:border-navy-400 dark:border-navy-600')
          }
        >
          <input type="radio" name={id} value={k} checked={value === k} onChange={() => onChange(k)} className="sr-only" />
          {label}
        </label>
      ))}
    </div>
  );
}

function Counter({ value, onChange, min, max }) {
  return (
    <div className="inline-flex items-center rounded-xl border border-slate-300 dark:border-navy-600">
      <button type="button" className="h-11 w-11 text-xl font-bold disabled:opacity-30" onClick={() => onChange(value - 1)} disabled={value <= min}>
        −
      </button>
      <span className="w-10 text-center text-lg font-semibold">{value}</span>
      <button type="button" className="h-11 w-11 text-xl font-bold disabled:opacity-30" onClick={() => onChange(value + 1)} disabled={value >= max}>
        +
      </button>
    </div>
  );
}

export default function RequestForm({ islands, userId, initial, origins = DEFAULT_ORIGINS }) {
  const router = useRouter();
  const today = todayMV();
  const validIsland = initial.island && islands.some((i) => String(i.id) === initial.island);
  const homeIsland = islands.find((i) => i.name.toLowerCase() === HOME_ORIGIN.toLowerCase());

  const [origin, setOrigin] = useState(origins.includes(initial.origin) ? initial.origin : HOME_ORIGIN);
  const [island, setIsland] = useState(validIsland ? initial.island : initial.other ? 'other' : '');
  const fromHome = origin === HOME_ORIGIN;
  const destIsland = fromHome ? island : homeIsland ? String(homeIsland.id) : '';
  const [other, setOther] = useState(initial.other || '');
  const [date, setDate] = useState(initial.date && initial.date >= today ? initial.date : '');
  const [time, setTime] = useState('any');
  const [seats, setSeats] = useState(1);
  const [infants, setInfants] = useState(0);
  const [tripType, setTripType] = useState('one_way');
  const [returnDate, setReturnDate] = useState('');
  const [returnTime, setReturnTime] = useState('any');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (!destIsland) return setError('Please choose a destination.');
    if (fromHome && island === 'other' && !other.trim()) return setError('Please type the island name.');
    if (!date || date < today) return setError('Please choose a travel date from today onwards.');
    if (tripType === 'return' && (!returnDate || returnDate < date))
      return setError('Return date must be on or after the travel date.');

    setLoading(true);
    const { data, error } = await createClient()
      .from('trip_requests')
      .insert({
        user_id: userId,
        origin,
        island_id: destIsland === 'other' ? null : Number(destIsland),
        destination_other: destIsland === 'other' ? other.trim() : null,
        travel_date: date,
        preferred_time: time,
        seats,
        infants,
        trip_type: tripType,
        return_date: tripType === 'return' ? returnDate : null,
        return_time: tripType === 'return' ? returnTime : null,
        note: note.trim() || null,
      })
      .select('id')
      .single();
    setLoading(false);
    if (error) return setError(errorMessage(error));
    router.push('/my-trips/' + data.id + '?new=1');
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="card mt-6 space-y-6 p-6 sm:p-8">
      {error && <div className="alert-error">{error}</div>}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="origin">From</label>
          <div className="grid grid-cols-2 gap-2" id="origin">
            {origins.map((o) => (
              <button
                type="button"
                key={o}
                onClick={() => setOrigin(o)}
                className={
                  'rounded-xl border px-3 py-3 text-sm font-semibold transition ' +
                  (origin === o
                    ? 'border-navy-700 bg-navy-800 text-white dark:border-sea-500 dark:bg-sea-500 dark:text-navy-950'
                    : 'border-slate-300 dark:border-navy-600')
                }
              >
                {o}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="label" htmlFor="island">To</label>
          {fromHome ? (
            <IslandPicker islands={islands} value={island} onChange={setIsland} exclude={[HOME_ORIGIN]} />
          ) : (
            <>
              <input className="input bg-slate-100 dark:bg-navy-800" value={HOME_ORIGIN} disabled />
              <p className="muted mt-1.5 text-xs">Trips from {origin} go to {HOME_ORIGIN} only.</p>
            </>
          )}
          {fromHome && island === 'other' && (
            <input
              className="input mt-2"
              placeholder="Type the island name"
              value={other}
              onChange={(e) => setOther(e.target.value)}
              required
            />
          )}
        </div>
      </div>

      <div>
        <label className="label">Trip type</label>
        <div className="grid grid-cols-2 gap-2">
          {[
            ['one_way', 'One-way'],
            ['return', 'Return'],
          ].map(([k, label]) => (
            <button
              type="button"
              key={k}
              onClick={() => setTripType(k)}
              className={
                'rounded-xl border px-3 py-3 text-sm font-semibold transition ' +
                (tripType === k
                  ? 'border-navy-700 bg-navy-800 text-white dark:border-sea-500 dark:bg-sea-500 dark:text-navy-950'
                  : 'border-slate-300 dark:border-navy-600')
              }
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="date">Travel date</label>
          <input id="date" type="date" className="input" min={today} value={date} onChange={(e) => setDate(e.target.value)} required />
        </div>
      </div>
      <div>
        <label className="label">Preferred time</label>
        <TimeSelect id="time" value={time} onChange={setTime} />
      </div>

      {tripType === 'return' && (
        <div className="space-y-4 rounded-2xl bg-slate-50 p-4 dark:bg-navy-950">
          <div className="sm:w-1/2">
            <label className="label" htmlFor="rdate">Return date</label>
            <input
              id="rdate"
              type="date"
              className="input"
              min={date || today}
              value={returnDate}
              onChange={(e) => setReturnDate(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="label">Preferred return time</label>
            <TimeSelect id="rtime" value={returnTime} onChange={setReturnTime} />
          </div>
        </div>
      )}

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label className="label">Seats</label>
          <Counter value={seats} onChange={setSeats} min={1} max={10} />
          <p className="muted mt-1.5 text-xs">Everyone aged 1 year and over needs a seat.</p>
        </div>
        <div>
          <label className="label">Infants under 1 year</label>
          <Counter value={infants} onChange={setInfants} min={0} max={5} />
          <p className="muted mt-1.5 text-xs">Free — no seat charged.</p>
        </div>
      </div>

      <div>
        <label className="label" htmlFor="note">Note (optional)</label>
        <textarea
          id="note"
          rows={3}
          className="input"
          placeholder="e.g. carrying a large bag, need to reach the hospital by 10am"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={300}
        />
      </div>

      <NoCancelNotice />

      <button className="btn-primary w-full py-3 text-base" disabled={loading}>
        {loading ? 'Sending…' : 'Send request'}
      </button>
    </form>
  );
}
