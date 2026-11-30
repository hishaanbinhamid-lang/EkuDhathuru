'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { destName, errorMessage, formatDate, formatDateTime, TIME_LABELS } from '@/lib/utils';

function downloadCSV(trip, passengers) {
  const head = ['#', 'Booking code', 'Full name', 'Address', 'Contact', 'Seats', 'Infants'];
  const rows = passengers.map((p, i) => [i + 1, p.code, p.name, p.address, p.contact, p.seats, p.infants]);
  const csv = [head, ...rows]
    .map((r) => r.map((c) => '"' + String(c ?? '').replace(/"/g, '""') + '"').join(','))
    .join('\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  const d = new Intl.DateTimeFormat('en-CA', { timeZone: 'Indian/Maldives' }).format(new Date(trip.departure_at));
  a.download = `passengers-${trip.destination.replace(/\W+/g, '-')}-${d}.csv`;
  a.click();
}

export default function TripActions({ trip, waiting, passengers }) {
  const router = useRouter();
  const [mode, setMode] = useState(null);
  const [reason, setReason] = useState('');
  const [picked, setPicked] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function run(fn, args) {
    setLoading(true);
    setError('');
    const { error } = await createClient().rpc(fn, args);
    setLoading(false);
    if (error) return setError(errorMessage(error));
    setMode(null);
    setPicked([]);
    setReason('');
    router.refresh();
  }

  const open = trip.status === 'open';

  return (
    <div className="no-print card space-y-4">
      <div className="flex flex-wrap gap-2">
        <button className="btn-secondary" onClick={() => window.print()}>🖨️ Print passenger list</button>
        <button className="btn-secondary" onClick={() => downloadCSV(trip, passengers)} disabled={passengers.length === 0}>
          ⬇️ Download list (CSV)
        </button>
        {open && (
          <>
            <button className="btn-secondary" onClick={() => setMode(mode === 'add' ? null : 'add')}>
              + Add waiting requests ({waiting.length})
            </button>
            <button className="btn-success" onClick={() => setMode(mode === 'complete' ? null : 'complete')}>✓ Mark completed</button>
            <button className="btn-danger" onClick={() => setMode(mode === 'cancel' ? null : 'cancel')}>Cancel trip</button>
          </>
        )}
      </div>

      {error && <div className="alert-error">{error}</div>}

      {mode === 'add' && (
        <div className="space-y-2 rounded-xl bg-slate-50 p-4 dark:bg-navy-950">
          {waiting.length === 0 ? (
            <p className="muted text-sm">No waiting requests for {trip.destination}.</p>
          ) : (
            <>
              <p className="text-sm font-medium">Choose requests to add (price stays {trip.price_per_seat} per seat):</p>
              {waiting.map((r) => (
                <label key={r.id} className="flex items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    checked={picked.includes(r.id)}
                    onChange={() => setPicked((p) => (p.includes(r.id) ? p.filter((x) => x !== r.id) : [...p, r.id]))}
                  />
                  <span>
                    <strong>{r.profiles?.full_name}</strong> · {r.seats} seat(s) · {destName(r)} · {formatDate(r.travel_date)} ·{' '}
                    {TIME_LABELS[r.preferred_time]}
                  </span>
                </label>
              ))}
              <button
                className="btn-primary mt-2"
                disabled={loading || picked.length === 0}
                onClick={() => run('add_requests_to_trip', { p_trip_id: trip.id, p_request_ids: picked })}
              >
                Add {picked.length} request(s)
              </button>
            </>
          )}
        </div>
      )}

      {mode === 'complete' && (
        <div className="space-y-2 rounded-xl bg-slate-50 p-4 dark:bg-navy-950">
          <p className="text-sm">
            Mark this trip as completed? Confirmed travelers become “Completed”. Unpaid seats are marked expired.
          </p>
          <button className="btn-success" disabled={loading} onClick={() => run('complete_trip', { p_trip_id: trip.id })}>
            Yes, trip is done
          </button>
        </div>
      )}

      {mode === 'cancel' && (
        <div className="space-y-2 rounded-xl bg-red-50 p-4 dark:bg-red-500/10">
          <p className="text-sm font-medium">
            Cancel the trip on {formatDateTime(trip.departure_at)}? Everyone who paid will be added to the refunds list.
          </p>
          <input className="input" placeholder="Reason (shown to travelers), e.g. Bad weather" value={reason} onChange={(e) => setReason(e.target.value)} />
          <button
            className="btn-danger"
            disabled={loading || !reason.trim()}
            onClick={() => run('cancel_trip', { p_trip_id: trip.id, p_reason: reason.trim() })}
          >
            Cancel trip
          </button>
        </div>
      )}
    </div>
  );
}
