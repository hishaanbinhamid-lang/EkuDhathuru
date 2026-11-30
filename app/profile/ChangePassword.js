'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { errorMessage } from '@/lib/utils';

export default function ChangePassword() {
  const [pw, setPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  async function save(e) {
    e.preventDefault();
    setError('');
    setDone(false);
    if (pw.length < 6) return setError('Password must be at least 6 characters.');
    if (pw !== confirm) return setError('The two passwords do not match.');
    setLoading(true);
    const { error } = await createClient().auth.updateUser({ password: pw });
    setLoading(false);
    if (error) return setError(errorMessage(error));
    setPw('');
    setConfirm('');
    setDone(true);
  }

  return (
    <form onSubmit={save} className="card space-y-4 p-6 sm:p-8">
      <h2 className="text-lg">Change password</h2>
      {error && <div className="alert-error">{error}</div>}
      {done && <div className="alert-success">Password changed.</div>}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="newpw">New password</label>
          <input id="newpw" className="input" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} required minLength={6} />
        </div>
        <div>
          <label className="label" htmlFor="confirmpw">Confirm</label>
          <input id="confirmpw" className="input" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required minLength={6} />
        </div>
      </div>
      <button className="btn-secondary" disabled={loading}>{loading ? 'Saving…' : 'Change password'}</button>
    </form>
  );
}
