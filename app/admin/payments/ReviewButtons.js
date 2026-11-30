'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { errorMessage } from '@/lib/utils';

export default function ReviewButtons({ paymentId }) {
  const router = useRouter();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function review(approve) {
    setLoading(true);
    setError('');
    const { error } = await createClient().rpc('review_payment', {
      p_payment_id: paymentId,
      p_approve: approve,
      p_reason: approve ? null : reason.trim(),
    });
    setLoading(false);
    if (error) return setError(errorMessage(error));
    router.refresh();
  }

  return (
    <div className="space-y-2">
      {error && <div className="alert-error">{error}</div>}
      {!rejecting ? (
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-success py-3" disabled={loading} onClick={() => review(true)}>✓ Approve</button>
          <button className="btn-secondary py-3 text-red-600 dark:text-red-400" disabled={loading} onClick={() => setRejecting(true)}>
            ✕ Reject
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <input
            className="input"
            placeholder="Reason, e.g. wrong amount, slip not clear"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-2">
            <button className="btn-danger" disabled={loading || !reason.trim()} onClick={() => review(false)}>Reject slip</button>
            <button className="btn-secondary" onClick={() => setRejecting(false)}>Back</button>
          </div>
        </div>
      )}
    </div>
  );
}
