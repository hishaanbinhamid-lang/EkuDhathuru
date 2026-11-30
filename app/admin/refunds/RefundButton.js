'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { errorMessage } from '@/lib/utils';

export default function RefundButton({ refundId }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function mark() {
    setLoading(true);
    setError('');
    const { error } = await createClient().rpc('mark_refunded', { p_refund_id: refundId });
    setLoading(false);
    if (error) return setError(errorMessage(error));
    router.refresh();
  }

  if (!confirm)
    return (
      <button className="btn-secondary !py-1.5 whitespace-nowrap" onClick={() => setConfirm(true)}>
        Mark refunded
      </button>
    );
  return (
    <div className="flex flex-col gap-1">
      <button className="btn-success !py-1.5 whitespace-nowrap" disabled={loading} onClick={mark}>Yes, money sent</button>
      <button className="text-xs muted hover:underline" onClick={() => setConfirm(false)}>Back</button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}
