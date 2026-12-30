'use client';

import NoCancelNotice from '@/components/NoCancelNotice';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import IslandPicker from '@/components/IslandPicker';
import { TIME_LABELS, todayMV, errorMessage, HOME_ORIGIN, DEFAULT_ORIGINS, FISHING_LABEL } from '@/lib/utils';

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

  const startFishing = initial.kind === 'fishing' || (initial.other || '').toLowerCase() === FISHING_LABEL.toLowerCase();
  const [kind, setKind] = useState(startFishing ? 'fishing' : 'travel');
  const fishing = kind === 'fishing';
  const [origin, setOrigin] = useState(origins.includes(initial.origin) ? initial.origin : HOME_ORIGIN);
  const [island, setIsland] = useState(validIsland ? initial.island : initial.other && !startFishing ? 'other' : '');
  const destIsland = island;
  function pickOrigin(o) {
    setOrigin(o);
    // The destination can't be the same island as the pick-up point
    const current = islands.find((i) => String(i.id) === island);
    if (current && current.name.toLowerCase() === o.toLowerCase()) setIsland('');
  }
  const [other, setOther] = useState(startFishing ? '' : initial.other || '');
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
    if (!fishing && !destIsland) return setError('Please choose a destination.');
    if (!fishing && island === 'other' && !other.trim()) return setError('Please type the island name.');
    if (!date || date < today) return setError('Please choose a date from today onwards.');
    if (!fishing && tripType === 'return' && (!returnDate || returnDate < date))
      return setError('Return date must be on or after the travel date.');

    setLoading(true);
    const { data, error } = await createClient()
      .from('trip_requests')
      .insert({
        user_id: userId,
        kind,
        origin,
        island_id: fishing || destIsland === 'other' ? null : Number(destIsland),
        destination_other: fishing ? FISHING_LABEL : destIsland === 'other' ? other.trim() : null,
        travel_date: date,
        preferred_time: time,
        seats,
        infants: fishing ? 0 : infants,
        trip_type: fishing ? 'one_way' : tripType,
        return_date: !fishing && tripType === 'return' ? returnDate : null,
        return_time: !fishing && tripType === 'return' ? returnTime : null,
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

      <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1.5 dark:bg-navy-950" role="group" aria-label="What would you like to book?">
        {[
          ['travel', 'Travel to an island'],
          ['fishing', 'Fishing trip'],
        ].map(([k, label]) => (
          <button
            type="button"
            key={k}
            aria-pressed={kind === k}
            onClick={() => setKind(k)}
            className={
              'rounded-xl px-3 py-3 text-sm font-semibold transition ' +
              (kind === k
                ? 'bg-navy-800 text-white shadow dark:bg-sea-500 dark:text-navy-950'
                : 'text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-navy-800')
            }
          >
            {label}
          </button>
        ))}
      </div>

      {fishing && (
        <div className="rounded-2xl border border-cyan-200 bg-cyan-50 p-4 text-sm dark:border-cyan-500/30 dark:bg-cyan-500/10">
          <p className="font-bold text-navy-800 dark:text-white">Group fishing trip</p>
          <p className="mt-1 text-cyan-900 dark:text-cyan-100">No destination needed. Choose your pick-up point and day, and we arrange the boat when a group forms.</p>
          <ul className="mt-2 space-y-1 text-slate-700 dark:text-slate-200">
            <li>✓ Fishing gear provided</li>
            <li>✓ Boat cost split equally</li>
            <li>✓ Catch shared equally by the group</li>
            <li>✓ Weather cancellations get a full refund</li>
            <li>✓ Children under 2 years cannot join</li>
          </ul>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="origin">Pick-up point</label>
          <div className="grid grid-cols-2 gap-2" id="origin">
            {origins.map((o) => (
              <button
                type="button"
                key={o}
                onClick={() => pickOrigin(o)}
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
        {!fishing && (
        <div>
          <label className="label" htmlFor="island">To</label>
          <IslandPicker islands={islands} value={island} onChange={setIsland} exclude={[origin]} />
          {island === 'other' && (
            <input
              className="input mt-2"
              placeholder="Type the island name"
              value={other}
              onChange={(e) => setOther(e.target.value)}
              required
            />
          )}
        </div>
        )}
      </div>

      {!fishing && (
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
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="date">{fishing ? 'Fishing date' : 'Travel date'}</label>
          <input id="date" type="date" className="input" min={today} value={date} onChange={(e) => setDate(e.target.value)} required />
        </div>
      </div>
      <div>
        <label className="label">Preferred time</label>
        <TimeSelect id="time" value={time} onChange={setTime} />
      </div>

      {!fishing && tripType === 'return' && (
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
          <label className="label">{fishing ? 'People in your group' : 'Seats'}</label>
          <Counter value={seats} onChange={setSeats} min={1} max={10} />
          <p className="muted mt-1.5 text-xs">{fishing ? 'Everyone pays the same share. No children under 2.' : 'Everyone aged 1 year and over needs a seat.'}</p>
        </div>
        {!fishing && (
        <div>
          <label className="label">Infants under 1 year</label>
          <Counter value={infants} onChange={setInfants} min={0} max={5} />
          <p className="muted mt-1.5 text-xs">Free — no seat charged.</p>
        </div>
        )}
      </div>

      <div>
        <label className="label" htmlFor="note">Note (optional)</label>
        <textarea
          id="note"
          rows={3}
          className="input"
          placeholder={fishing ? 'e.g. first time fishing, bringing my own rod' : 'e.g. carrying a large bag, need to reach the hospital by 10am'}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={300}
        />
      </div>

      <NoCancelNotice />

      <button className="btn-primary w-full py-3 text-base" disabled={loading}>
        {loading ? 'Sending…' : fishing ? 'Request fishing trip' : 'Send request'}
      </button>
    </form>
  );
}
