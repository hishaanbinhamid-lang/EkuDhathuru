'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { errorMessage } from '@/lib/utils';

const EMPTY = { vessel_name: '', captain_name: '', captain_contact: '', seats: '', account_name: '', account_number: '', notes: '' };

function VesselForm({ initial, onCancel, onSaved }) {
  const [v, setV] = useState({ ...EMPTY, ...initial, seats: initial?.seats ?? '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });

  async function save(e) {
    e.preventDefault();
    setError('');
    if (!(Number(v.seats) > 0)) return setError('Enter the number of seats.');
    const payload = {
      vessel_name: v.vessel_name.trim(),
      captain_name: v.captain_name.trim(),
      captain_contact: v.captain_contact.trim(),
      seats: Number(v.seats),
      account_name: v.account_name.trim() || null,
      account_number: v.account_number.trim() || null,
      notes: v.notes.trim() || null,
    };
    setLoading(true);
    const supabase = createClient();
    const { error } = initial?.id
      ? await supabase.from('vessels').update(payload).eq('id', initial.id)
      : await supabase.from('vessels').insert(payload);
    setLoading(false);
    if (error) return setError(errorMessage(error));
    onSaved();
  }

  return (
    <form onSubmit={save} className="space-y-4">
      {error && <div className="alert-error">{error}</div>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label className="label" htmlFor="vname">Vessel name</label>
          <input id="vname" className="input" value={v.vessel_name} onChange={set('vessel_name')} required />
        </div>
        <div>
          <label className="label" htmlFor="vseats">Number of seats</label>
          <input id="vseats" type="number" min={1} className="input" value={v.seats} onChange={set('seats')} required />
        </div>
        <div>
          <label className="label" htmlFor="cname">Captain full name</label>
          <input id="cname" className="input" value={v.captain_name} onChange={set('captain_name')} required />
        </div>
        <div>
          <label className="label" htmlFor="ccontact">Captain contact</label>
          <input id="ccontact" type="tel" inputMode="tel" className="input" value={v.captain_contact} onChange={set('captain_contact')} required />
        </div>
        <div>
          <label className="label" htmlFor="aname">Account name</label>
          <input id="aname" className="input" value={v.account_name || ''} onChange={set('account_name')} />
        </div>
        <div>
          <label className="label" htmlFor="anum">Account number</label>
          <input id="anum" inputMode="numeric" className="input font-mono" value={v.account_number || ''} onChange={set('account_number')} />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="vnotes">Notes (optional)</label>
        <input id="vnotes" className="input" placeholder="e.g. usual hire cost, best for rough sea" value={v.notes || ''} onChange={set('notes')} />
      </div>
      <div className="flex gap-2">
        <button className="btn-primary" disabled={loading}>{loading ? 'Saving…' : initial?.id ? 'Save changes' : 'Add vessel'}</button>
        {onCancel && <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}

export default function VesselManager({ vessels, tripCounts }) {
  const router = useRouter();
  const [adding, setAdding] = useState(vessels.length === 0);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');

  async function toggleActive(v) {
    setError('');
    const { error } = await createClient().from('vessels').update({ active: !v.active }).eq('id', v.id);
    if (error) return setError(errorMessage(error));
    router.refresh();
  }

  function saved() {
    setAdding(false);
    setEditing(null);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {error && <div className="alert-error">{error}</div>}

      {adding ? (
        <div className="card">
          <h2 className="mb-4 text-lg">Add a vessel</h2>
          <VesselForm initial={null} onCancel={vessels.length ? () => setAdding(false) : null} onSaved={saved} />
        </div>
      ) : (
        <button className="btn-primary" onClick={() => setAdding(true)}>+ Add vessel</button>
      )}

      {vessels.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {vessels.map((v) =>
            editing === v.id ? (
              <div key={v.id} className="card md:col-span-2">
                <h2 className="mb-4 text-lg">Edit {v.vessel_name}</h2>
                <VesselForm initial={v} onCancel={() => setEditing(null)} onSaved={saved} />
              </div>
            ) : (
              <div key={v.id} className={'card space-y-3 ' + (v.active ? '' : 'opacity-60')}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-xl">{v.vessel_name}</h2>
                    <p className="muted text-sm">
                      {v.seats} seats · {tripCounts[v.id] || 0} trip{(tripCounts[v.id] || 0) === 1 ? '' : 's'}
                      {!v.active && ' · hidden'}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button className="btn-secondary !px-3 !py-1.5 text-xs" onClick={() => setEditing(v.id)}>Edit</button>
                    <button className="btn-secondary !px-3 !py-1.5 text-xs" onClick={() => toggleActive(v)}>
                      {v.active ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>
                <div className="grid gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <p className="muted text-xs">Captain</p>
                    <p className="font-semibold">{v.captain_name}</p>
                    <a href={'tel:' + v.captain_contact} className="text-navy-600 hover:underline dark:text-sea-400">{v.captain_contact}</a>
                  </div>
                  <div>
                    <p className="muted text-xs">Account</p>
                    <p className="font-semibold">{v.account_name || '—'}</p>
                    <p className="font-mono">{v.account_number || '—'}</p>
                  </div>
                </div>
                {v.notes && <p className="muted text-sm">{v.notes}</p>}
              </div>
            )
          )}
        </div>
      )}
      <p className="muted text-xs">Hidden vessels don't appear when arranging trips, but past trips keep their details.</p>
    </div>
  );
}
