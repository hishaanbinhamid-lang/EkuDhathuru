'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { errorMessage } from '@/lib/utils';

export default function TravelerActions({ id, status, name }) {
  const router = useRouter();
  const [mode, setMode] = useState(null);
  const [pw, setPw] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  async function setStatus(s) {
    setLoading(true);
    setError('');
    const { error } = await createClient().from('profiles').update({ status: s }).eq('id', id);
    setLoading(false);
    if (error) return setError(errorMessage(error));
    router.refresh();
  }

  async function resetPassword() {
    setLoading(true);
    setError('');
    setMsg('');
    const { error } = await createClient().rpc('admin_set_password', { p_user: id, p_password: pw });
    setLoading(false);
    if (error) return setError(errorMessage(error));
    setMsg(`New password set. Tell ${name || 'the traveler'}: ${pw}`);
    setPw('');
    setMode(null);
  }

  return (
    <div className="flex min-w-[10rem] flex-col items-start gap-1.5">
      <div className="flex flex-wrap gap-1.5">
        {status !== 'approved' && (
          <button className="btn-success !px-3 !py-1.5 text-xs" disabled={loading} onClick={() => setStatus('approved')}>
            ✓ Approve
          </button>
        )}
        {status === 'pending' && (
          <button className="btn-secondary !px-3 !py-1.5 text-xs text-red-600 dark:text-red-400" disabled={loading} onClick={() => setStatus('rejected')}>
            ✕ Reject
          </button>
        )}
        {status === 'approved' && (
          <button className="btn-secondary !px-3 !py-1.5 text-xs text-red-600 dark:text-red-400" disabled={loading} onClick={() => setStatus('rejected')}>
            Block
          </button>
        )}
        <button className="btn-secondary !px-3 !py-1.5 text-xs" onClick={() => setMode(mode === 'pw' ? null : 'pw')}>
          Reset password
        </button>
      </div>
      {mode === 'pw' && (
        <div className="flex gap-1.5">
          <input
            className="rounded-lg border border-slate-300 bg-transparent px-2 py-1 text-xs dark:border-navy-600"
            placeholder="New password (6+)"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
          />
          <button className="btn-primary !px-3 !py-1 text-xs" disabled={loading || pw.length < 6} onClick={resetPassword}>
            Set
          </button>
        </div>
      )}
      {msg && <span className="text-xs text-emerald-700 dark:text-emerald-400">{msg}</span>}
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}
