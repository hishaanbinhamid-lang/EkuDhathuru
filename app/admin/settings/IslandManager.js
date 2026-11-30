'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { ATOLL_NAMES, errorMessage } from '@/lib/utils';

const TYPES = ['Inhabited', 'Uninhabited', 'Resort', 'Industrial', 'Protected', 'Proposed resort'];

export default function IslandManager({ islands }) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [atoll, setAtoll] = useState('all');
  const [name, setName] = useState('');
  const [newAtoll, setNewAtoll] = useState('HDh');
  const [newType, setNewType] = useState('Inhabited');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(null);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return islands.filter((i) => (atoll === 'all' || i.atoll === atoll) && (!q || i.name.toLowerCase().includes(q)));
  }, [islands, query, atoll]);

  async function update(id, patch) {
    setBusy(id);
    setError('');
    const { error } = await createClient().from('islands').update(patch).eq('id', id);
    setBusy(null);
    if (error) return setError(errorMessage(error));
    router.refresh();
  }

  async function add(e) {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy('new');
    setError('');
    const { error } = await createClient()
      .from('islands')
      .insert({ name: name.trim(), atoll: newAtoll, type: newType, sort_order: newType === 'Inhabited' ? 10 : 20 });
    setBusy(null);
    if (error) return setError(errorMessage(error));
    setName('');
    router.refresh();
  }

  async function rename(i) {
    const n = window.prompt('New name for ' + i.name, i.name);
    if (n && n.trim() && n.trim() !== i.name) update(i.id, { name: n.trim() });
  }

  return (
    <div className="card space-y-4">
      <div>
        <h2 className="text-lg">Islands ({islands.length})</h2>
        <p className="muted text-sm">Hidden islands don't show in the destination list. “Popular” islands show at the top.</p>
      </div>
      {error && <div className="alert-error">{error}</div>}

      <form onSubmit={add} className="grid gap-2 rounded-xl bg-slate-50 p-3 dark:bg-navy-950 sm:grid-cols-4">
        <input className="input" placeholder="New island name" value={name} onChange={(e) => setName(e.target.value)} />
        <select className="input" value={newAtoll} onChange={(e) => setNewAtoll(e.target.value)}>
          {Object.entries(ATOLL_NAMES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select className="input" value={newType} onChange={(e) => setNewType(e.target.value)}>
          {TYPES.map((t) => <option key={t}>{t}</option>)}
        </select>
        <button className="btn-primary" disabled={busy === 'new' || !name.trim()}>+ Add island</button>
      </form>

      <div className="flex flex-wrap gap-2">
        <input type="search" className="input max-w-xs" placeholder="Search…" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select className="input max-w-[12rem]" value={atoll} onChange={(e) => setAtoll(e.target.value)}>
          <option value="all">All atolls</option>
          {Object.entries(ATOLL_NAMES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      <div className="table-wrap max-h-[32rem] overflow-y-auto">
        <table className="table">
          <thead><tr><th>Island</th><th>Atoll</th><th>Type</th><th>Popular</th><th>Shown</th><th></th></tr></thead>
          <tbody>
            {list.map((i) => (
              <tr key={i.id} className={i.active ? '' : 'opacity-50'}>
                <td className="font-medium">{i.name}</td>
                <td>{ATOLL_NAMES[i.atoll]}</td>
                <td>
                  <select
                    className="rounded-lg border border-slate-300 bg-transparent px-2 py-1 text-xs dark:border-navy-600"
                    value={i.type}
                    disabled={busy === i.id}
                    onChange={(e) =>
                      update(i.id, { type: e.target.value, sort_order: i.sort_order === 0 ? 0 : e.target.value === 'Inhabited' ? 10 : 20 })
                    }
                  >
                    {TYPES.map((t) => <option key={t}>{t}</option>)}
                  </select>
                </td>
                <td>
                  <input
                    type="checkbox"
                    checked={i.sort_order === 0}
                    disabled={busy === i.id}
                    onChange={(e) => update(i.id, { sort_order: e.target.checked ? 0 : i.type === 'Inhabited' ? 10 : 20 })}
                  />
                </td>
                <td>
                  <input type="checkbox" checked={i.active} disabled={busy === i.id} onChange={(e) => update(i.id, { active: e.target.checked })} />
                </td>
                <td>
                  <button className="text-xs font-semibold text-navy-600 hover:underline dark:text-sea-400" onClick={() => rename(i)}>
                    Rename
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
