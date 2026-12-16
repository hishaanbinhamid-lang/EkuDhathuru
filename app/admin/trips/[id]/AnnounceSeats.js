'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { errorMessage, formatDateTime } from '@/lib/utils';

// Admin: send a "seats available" message on Telegram to all approved users
export default function AnnounceSeats({ tripId, left, announcedAt, announcedTo }) {
  const router = useRouter();
  const [count, setCount] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');

  async function call(send) {
    setLoading(true);
    setError('');
    const { data, error } = await createClient().rpc('admin_announce_trip', { p_trip_id: tripId, p_send: send });
    setLoading(false);
    if (error) return setError(errorMessage(error));
    if (!send) return setCount(data);
    setCount(null);
    setDone(`Sent to ${data} ${data === 1 ? 'user' : 'users'} on Telegram.`);
    router.refresh();
  }

  return (
    <div className="no-print card space-y-3">
      <div>
        <h2 className="text-lg">Announce vacant seats</h2>
        <p className="muted mt-1 text-sm">
          {left} {left === 1 ? 'seat is' : 'seats are'} still free. Send a Telegram message to all approved users (except people
          already on this trip) with the trip details and a link to join.
        </p>
        {announcedAt && (
          <p className="muted mt-1 text-xs">
            Last announced {formatDateTime(announcedAt)}{announcedTo != null ? ` to ${announcedTo} users` : ''}.
          </p>
        )}
      </div>
      {error && <div className="alert-error">{error}</div>}
      {done && <div className="alert-success">{done}</div>}
      {count === null ? (
        <button type="button" className="btn w-full bg-[#229ED9] text-white hover:bg-[#1c8cc2] sm:w-auto" onClick={() => call(false)} disabled={loading}>
          {loading ? 'Checking…' : '📣 Announce on Telegram'}
        </button>
      ) : count === 0 ? (
        <div className="alert-info">
          No users to send to yet: nobody else has connected Telegram. Use the Share button above to post the trip in your groups.
          <button type="button" className="ml-2 font-semibold underline" onClick={() => setCount(null)}>OK</button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium">Send to {count} {count === 1 ? 'user' : 'users'}?</span>
          <button type="button" className="btn-primary" onClick={() => call(true)} disabled={loading}>
            {loading ? 'Sending…' : 'Yes, send'}
          </button>
          <button type="button" className="btn-secondary" onClick={() => setCount(null)} disabled={loading}>Cancel</button>
        </div>
      )}
      <p className="muted text-xs">Only users who connected Telegram get this. To reach everyone else, use the Share button above (Viber, WhatsApp, Facebook).</p>
    </div>
  );
}
