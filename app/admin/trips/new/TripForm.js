'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import IslandPicker from '@/components/IslandPicker';
import { calcPrice, destName, errorMessage, formatDate, formatMVR, localToISO, TIME_LABELS, HOME_ORIGIN, DEFAULT_ORIGINS } from '@/lib/utils';

export default function TripForm({ requests: allRequests, settings, islands, initial, vessels = [] }) {
  const router = useRouter();
  const origins = settings?.origins?.length ? settings.origins : DEFAULT_ORIGINS;
  const [origin, setOrigin] = useState(origins.includes(initial.origin) ? initial.origin : HOME_ORIGIN);
  const requests = useMemo(() => allRequests.filter((r) => (r.origin || HOME_ORIGIN) === origin), [allRequests, origin]);
  const homeIsland = islands.find((i) => i.name.toLowerCase() === HOME_ORIGIN.toLowerCase());
  const initialIsland = initial.island && islands.some((i) => String(i.id) === initial.island) ? initial.island : initial.dest ? 'other' : '';

  const [island, setIsland] = useState(initialIsland);
  const [destOther, setDestOther] = useState(initialIsland === 'other' ? initial.dest : '');
  const [showAll, setShowAll] = useState(!initial.dest);
  const [selected, setSelected] = useState(() => {
    if (!initial.dest) return [];
    return allRequests
      .filter((r) => (r.origin || HOME_ORIGIN) === (initial.origin || HOME_ORIGIN))
      .filter((r) => destName(r).toLowerCase() === initial.dest.toLowerCase() && (!initial.date || r.travel_date === initial.date))
      .map((r) => r.id);
  });
  const [vesselId, setVesselId] = useState('');
  const [vessel, setVessel] = useState('');
  const [vesselContact, setVesselContact] = useState('');
  const [capacity, setCapacity] = useState(12);
  const [departure, setDeparture] = useState(initial.date ? initial.date + 'T07:00' : '');
  const [meeting, setMeeting] = useState((origins.includes(initial.origin) ? initial.origin : HOME_ORIGIN) + ' jetty');

  function pickVessel(id) {
    setVesselId(id);
    const v = vessels.find((x) => x.id === id);
    if (v) {
      setVessel(v.vessel_name);
      setVesselContact(v.captain_contact || '');
      setCapacity(v.seats);
    }
  }

  function changeOrigin(o) {
    setOrigin(o);
    setSelected([]);
    setMeeting(o + ' jetty');
    if (o !== HOME_ORIGIN && homeIsland) setIsland(String(homeIsland.id));
  }
  const [hasReturn, setHasReturn] = useState(false);
  const [returnAt, setReturnAt] = useState('');
  const [cost, setCost] = useState('');
  const [fee, setFee] = useState(String(settings?.default_service_fee ?? 0));
  const [override, setOverride] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const destination = origin !== HOME_ORIGIN ? HOME_ORIGIN : island === 'other' ? destOther.trim() : islands.find((i) => String(i.id) === island)?.name || '';

  const visible = useMemo(() => {
    if (showAll || !destination) return requests;
    return requests.filter((r) => destName(r).toLowerCase() === destination.toLowerCase());
  }, [requests, showAll, destination]);

  const seats = requests.filter((r) => selected.includes(r.id)).reduce((a, r) => a + r.seats, 0);
  const infants = requests.filter((r) => selected.includes(r.id)).reduce((a, r) => a + r.infants, 0);
  const autoPrice = calcPrice(cost, fee, seats, settings?.rounding ?? 5);
  const price = Number(override) > 0 ? Number(override) : autoPrice;
  const collected = price * seats;
  const deadlineHours = settings?.payment_deadline_hours ?? 2;

  function toggle(id) {
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  }

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (!destination) return setError('Choose the destination.');
    if (selected.length === 0) return setError('Select at least one request.');
    if (seats > capacity) return setError(`Selected seats (${seats}) are more than the vessel capacity (${capacity}).`);
    if (!departure) return setError('Enter the departure date and time.');
    if (!(Number(cost) > 0) && !(Number(override) > 0)) return setError('Enter the vessel hire cost (or a manual price).');

    setLoading(true);
    const { data, error } = await createClient().rpc('create_trip', {
      p_origin: origin,
      p_island_id: origin !== HOME_ORIGIN ? (homeIsland ? homeIsland.id : null) : island === 'other' ? null : Number(island),
      p_destination: destination,
      p_vessel_id: vesselId || null,
      p_vessel_name: vessel.trim(),
      p_vessel_contact: vesselContact.trim() || null,
      p_capacity: Number(capacity),
      p_departure_at: localToISO(departure),
      p_meeting_point: meeting,
      p_return_at: hasReturn && returnAt ? localToISO(returnAt) : null,
      p_vessel_cost: Number(cost) || 0,
      p_service_fee: Number(fee) || 0,
      p_price_override: Number(override) > 0 ? Number(override) : null,
      p_notes: notes.trim() || null,
      p_request_ids: selected,
    });
    setLoading(false);
    if (error) return setError(errorMessage(error));
    router.push('/admin/trips/' + data);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-5">
      <div className="space-y-6 lg:col-span-3">
        <div className="card space-y-4">
          <h2 className="text-lg">1. Route & requests</h2>
          <div>
            <label className="label">From</label>
            <div className="flex flex-wrap gap-2">
              {origins.map((o) => (
                <button
                  type="button"
                  key={o}
                  onClick={() => changeOrigin(o)}
                  className={(origin === o ? 'btn-primary' : 'btn-secondary') + ' !py-2'}
                >
                  {o}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="label">Destination</label>
            {origin === HOME_ORIGIN ? (
              <>
                <IslandPicker islands={islands} value={island} onChange={setIsland} exclude={[HOME_ORIGIN]} />
                {island === 'other' && (
                  <input className="input mt-2" placeholder="Island name" value={destOther} onChange={(e) => setDestOther(e.target.value)} />
                )}
              </>
            ) : (
              <input className="input bg-slate-100 dark:bg-navy-800" value={HOME_ORIGIN} disabled />
            )}
          </div>
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">Waiting requests ({visible.length})</p>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} />
              Show all destinations
            </label>
          </div>
          <div className="max-h-[28rem] space-y-2 overflow-y-auto pr-1">
            {visible.length === 0 && <p className="muted text-sm">No waiting requests for this destination.</p>}
            {visible.map((r) => (
              <label
                key={r.id}
                className={
                  'flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm transition ' +
                  (selected.includes(r.id) ? 'border-navy-600 bg-navy-50 dark:border-sea-500 dark:bg-sea-500/10' : 'border-slate-200 dark:border-navy-700')
                }
              >
                <input type="checkbox" className="mt-1" checked={selected.includes(r.id)} onChange={() => toggle(r.id)} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap justify-between gap-2">
                    <span className="font-semibold">{r.profiles?.full_name || '—'}</span>
                    <span className="font-semibold">{r.seats} seat{r.seats > 1 ? 's' : ''}{r.infants ? ` + ${r.infants} infant` : ''}</span>
                  </div>
                  <p className="muted">
                    {destName(r)} · {formatDate(r.travel_date)} · {TIME_LABELS[r.preferred_time]}
                    {r.trip_type === 'return' ? ` · Return ${formatDate(r.return_date)}` : ''}
                  </p>
                  {r.note && <p className="mt-1 text-xs italic">“{r.note}”</p>}
                </div>
              </label>
            ))}
          </div>
        </div>

        <div className="card space-y-4">
          <h2 className="text-lg">2. Vessel & time</h2>
          <div>
            <label className="label">Saved vessel</label>
            <select className="input" value={vesselId} onChange={(e) => pickVessel(e.target.value)}>
              <option value="">— Choose a vessel (or type the details below) —</option>
              {vessels.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.vessel_name} · {v.captain_name} · {v.seats} seats
                </option>
              ))}
            </select>
            {vessels.length === 0 && (
              <p className="muted mt-1 text-xs">
                No saved vessels yet. Add them in <a href="/admin/vessels" className="underline">Admin → Vessels</a>.
              </p>
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Vessel name</label>
              <input className="input" value={vessel} onChange={(e) => setVessel(e.target.value)} required />
            </div>
            <div>
              <label className="label">Captain / vessel contact</label>
              <input className="input" value={vesselContact} onChange={(e) => setVesselContact(e.target.value)} />
            </div>
            <div>
              <label className="label">Capacity (seats)</label>
              <input type="number" min={1} className="input" value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} required />
            </div>
            <div>
              <label className="label">Meeting point</label>
              <input className="input" value={meeting} onChange={(e) => setMeeting(e.target.value)} />
            </div>
            <div>
              <label className="label">Departure (Maldives time)</label>
              <input type="datetime-local" className="input" value={departure} onChange={(e) => setDeparture(e.target.value)} required />
            </div>
            <div>
              <label className="flex items-center gap-2 label">
                <input type="checkbox" checked={hasReturn} onChange={(e) => setHasReturn(e.target.checked)} /> Return trip
              </label>
              {hasReturn && (
                <input type="datetime-local" className="input" value={returnAt} onChange={(e) => setReturnAt(e.target.value)} />
              )}
            </div>
          </div>
          <div>
            <label className="label">Notes for travelers (optional)</label>
            <textarea rows={2} className="input" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </div>
      </div>

      <div className="lg:col-span-2">
        <div className="card space-y-4 lg:sticky lg:top-20">
          <h2 className="text-lg">3. Cost & price</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Vessel hire (MVR)</label>
              <input type="number" min={0} step="0.01" className="input" value={cost} onChange={(e) => setCost(e.target.value)} />
            </div>
            <div>
              <label className="label">Service fee (MVR)</label>
              <input type="number" min={0} step="0.01" className="input" value={fee} onChange={(e) => setFee(e.target.value)} />
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 p-4 text-sm dark:bg-navy-950">
            <div className="flex justify-between"><span className="muted">Selected seats</span><strong>{seats} / {capacity}</strong></div>
            {infants > 0 && <div className="flex justify-between"><span className="muted">Infants (free)</span><strong>{infants}</strong></div>}
            <div className="flex justify-between"><span className="muted">Total cost</span><strong>{formatMVR((Number(cost) || 0) + (Number(fee) || 0))}</strong></div>
            <div className="flex justify-between"><span className="muted">Auto price (rounded up to {settings?.rounding ?? 5})</span><strong>{formatMVR(autoPrice)}</strong></div>
            <div className="mt-3 border-t border-slate-200 pt-3 dark:border-navy-700">
              <div className="flex items-end justify-between">
                <span className="font-semibold">Price per seat</span>
                <span className="text-2xl font-extrabold text-navy-800 dark:text-white">{formatMVR(price)}</span>
              </div>
              <div className="flex justify-between"><span className="muted">You will collect</span><strong>{formatMVR(collected)}</strong></div>
            </div>
          </div>
          <div>
            <label className="label">Manual price per seat (optional)</label>
            <input type="number" min={0} step="1" className="input" placeholder="Leave empty to use auto price" value={override} onChange={(e) => setOverride(e.target.value)} />
          </div>
          <p className="muted text-xs">Payment deadline will be {deadlineHours} hours before departure. The price stays fixed after publishing.</p>
          {error && <div className="alert-error">{error}</div>}
          <button className="btn-primary w-full py-3 text-base" disabled={loading}>
            {loading ? 'Publishing…' : `Publish trip for ${selected.length} request${selected.length === 1 ? '' : 's'}`}
          </button>
        </div>
      </div>
    </form>
  );
}
