'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { errorMessage } from '@/lib/utils';

const FIELDS = [
  { key: 'bml_account_name', label: 'BML account name', type: 'text' },
  { key: 'bml_account_number', label: 'BML account number', type: 'text' },
  { key: 'contact_number', label: 'Contact number', type: 'text' },
  { key: 'payment_deadline_hours', label: 'Payment deadline (hours before departure)', type: 'number' },
  { key: 'refund_cutoff_hours', label: 'Refund cut-off (hours before departure)', type: 'number' },
  { key: 'default_service_fee', label: 'Default service fee per trip (MVR)', type: 'number' },
  { key: 'rounding', label: 'Round price per seat up to nearest (MVR)', type: 'number' },
];

export default function SettingsForm({ settings }) {
  const router = useRouter();
  const [values, setValues] = useState(() => Object.fromEntries(FIELDS.map((f) => [f.key, settings?.[f.key] ?? ''])));
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  async function save(e) {
    e.preventDefault();
    setLoading(true);
    setMsg('');
    setError('');
    const payload = {};
    FIELDS.forEach((f) => (payload[f.key] = f.type === 'number' ? Number(values[f.key]) || 0 : String(values[f.key]).trim()));
    payload.updated_at = new Date().toISOString();
    const { error } = await createClient().from('settings').update(payload).eq('id', 1);
    setLoading(false);
    if (error) return setError(errorMessage(error));
    setMsg('Settings saved.');
    router.refresh();
  }

  return (
    <form onSubmit={save} className="card space-y-4">
      <h2 className="text-lg">General</h2>
      {msg && <div className="alert-success">{msg}</div>}
      {error && <div className="alert-error">{error}</div>}
      <div className="grid gap-4 sm:grid-cols-2">
        {FIELDS.map((f) => (
          <div key={f.key}>
            <label className="label">{f.label}</label>
            <input
              className="input"
              type={f.type}
              min={f.type === 'number' ? 0 : undefined}
              step={f.type === 'number' ? 'any' : undefined}
              value={values[f.key]}
              onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
              required={f.type === 'text'}
            />
          </div>
        ))}
      </div>
      <p className="muted text-xs">Changes to the payment deadline apply to trips arranged after saving.</p>
      <button className="btn-primary" disabled={loading}>{loading ? 'Saving…' : 'Save settings'}</button>
    </form>
  );
}
