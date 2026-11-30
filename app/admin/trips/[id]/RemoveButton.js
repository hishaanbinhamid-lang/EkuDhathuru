'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { errorMessage } from '@/lib/utils';

export default function RemoveButton({ requestId }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function remove() {
    setLoading(true);
    setError('');
    const { error } = await createClient().rpc('remove_request_from_trip', { p_request_id: requestId });
    setLoading(false);
    if (error) return setError(errorMessage(error));
    router.refresh();
  }

  return (
    <span>
      <button className="text-xs font-semibold text-red-600 hover:underline dark:text-red-400" onClick={remove} disabled={loading}>
        {loading ? '…' : 'Remove'}
      </button>
      {error && <span className="block text-xs text-red-600">{error}</span>}
    </span>
  );
}
