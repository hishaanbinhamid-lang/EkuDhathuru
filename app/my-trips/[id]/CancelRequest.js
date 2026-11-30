'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { errorMessage, formatDateTime } from '@/lib/utils';

export default function CancelRequest({ requestId, paid, refundCutoff, cutoffHours }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const beforeCutoff = refundCutoff ? new Date() <= new Date(refundCutoff) : true;

  async function cancel() {
    setLoading(true);
    setError('');
    const { error } = await createClient().rpc('cancel_my_request', { p_request_id: requestId });
    setLoading(false);
    if (error) {
      setError(errorMessage(error));
      return;
    }
    setConfirming(false);
    router.refresh();
  }

  return (
    <div className="card">
      <h2 className="text-lg">Cancel this request</h2>
      {paid ? (
        beforeCutoff ? (
          <p className="muted mt-1 text-sm">
            You can cancel and get a full refund until <strong>{formatDateTime(refundCutoff)}</strong> ({cutoffHours} hours before
            departure).
          </p>
        ) : (
          <p className="mt-1 text-sm font-medium text-red-600 dark:text-red-400">
            The refund cut-off has passed. If you cancel now, you will not get a refund.
          </p>
        )
      ) : (
        <p className="muted mt-1 text-sm">You haven't paid yet, so you can cancel at no cost.</p>
      )}
      {error && <div className="alert-error mt-3">{error}</div>}
      {!confirming ? (
        <button className="btn-secondary mt-4 text-red-600 dark:text-red-400" onClick={() => setConfirming(true)}>
          Cancel request
        </button>
      ) : (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium">Are you sure?</span>
          <button className="btn-danger" onClick={cancel} disabled={loading}>
            {loading ? 'Cancelling…' : paid && !beforeCutoff ? 'Yes, cancel without refund' : 'Yes, cancel'}
          </button>
          <button className="btn-secondary" onClick={() => setConfirming(false)} disabled={loading}>
            Keep my seat
          </button>
        </div>
      )}
    </div>
  );
}
