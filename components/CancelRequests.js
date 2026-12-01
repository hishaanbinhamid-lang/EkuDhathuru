'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { errorMessage } from '@/lib/utils';

// Admin: cancel one or many requests with a reason the travelers will see.
export default function CancelRequests({ ids, label = 'Cancel', small = false, paidCount = 0 }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('Not enough travelers for this trip');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(0);

  async function cancel() {
    setLoading(true);
    setError('');
    const { data, error } = await createClient().rpc('admin_cancel_requests', { p_request_ids: ids, p_reason: reason.trim() });
    setLoading(false);
    if (error) return setError(errorMessage(error));
    setDone(data || ids.length);
    setOpen(false);
    router.refresh();
  }

  if (done)
    return (
      <span className="text-xs text-emerald-700 dark:text-emerald-400">
        ✓ {done} cancelled.{' '}
        <Link href="/admin/requests?status=cancelled" className="font-semibold underline">Send messages →</Link>
      </span>
    );

  return (
    <div className="inline-flex flex-col items-start gap-1.5">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={
            small
              ? 'text-xs font-semibold text-red-600 hover:underline dark:text-red-400'
              : 'btn-secondary text-red-600 dark:text-red-400'
          }
        >
          {label}
        </button>
      ) : (
        <div className="w-full min-w-[16rem] space-y-2 rounded-xl bg-red-50 p-3 text-left dark:bg-red-500/10">
          <p className="text-xs font-medium">
            Cancel {ids.length} request{ids.length > 1 ? 's' : ''}? Travelers will see the reason.
            {paidCount > 0 && ` ${paidCount} already paid and will be added to Refunds.`}
          </p>
          <input className="input !py-1.5 text-sm" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason" />
          <div className="flex gap-2">
            <button type="button" className="btn-danger !py-1.5 text-xs" disabled={loading} onClick={cancel}>
              {loading ? 'Cancelling…' : 'Yes, cancel'}
            </button>
            <button type="button" className="btn-secondary !py-1.5 text-xs" onClick={() => setOpen(false)}>
              Back
            </button>
          </div>
        </div>
      )}
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}
