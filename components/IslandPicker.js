'use client';

import { useMemo, useState } from 'react';
import { ATOLL_NAMES } from '@/lib/utils';

// Searchable island dropdown, grouped by atoll, inhabited islands first.
// value: island id as string, or 'other'
export default function IslandPicker({ islands, value, onChange, id = 'island', exclude = [] }) {
  const [query, setQuery] = useState('');

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const skip = exclude.map((x) => String(x).toLowerCase());
    const list = (islands || []).filter((i) => !skip.includes(i.name.toLowerCase()) && (!q || i.name.toLowerCase().includes(q)));
    const popular = list.filter((i) => i.sort_order === 0);
    const byAtoll = ['HDh', 'HA', 'Sh', 'Other']
      .map((a) => ({
        atoll: a,
        items: list
          .filter((i) => i.atoll === a && i.sort_order !== 0)
          .sort((x, y) => x.sort_order - y.sort_order || x.name.localeCompare(y.name)),
      }))
      .filter((g) => g.items.length > 0);
    return { popular, byAtoll, count: list.length };
  }, [islands, query, exclude]);

  return (
    <div className="space-y-2">
      <input
        type="search"
        className="input"
        placeholder="Search island…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Search island"
      />
      <select id={id} className="input" value={value} onChange={(e) => onChange(e.target.value)} required>
        <option value="" disabled>
          {groups.count === 0 ? 'No island found — choose Other' : 'Select destination island'}
        </option>
        {groups.popular.length > 0 && (
          <optgroup label="Popular">
            {groups.popular.map((i) => (
              <option key={i.id} value={String(i.id)}>
                {i.name}
              </option>
            ))}
          </optgroup>
        )}
        {groups.byAtoll.map((g) => (
          <optgroup key={g.atoll} label={ATOLL_NAMES[g.atoll] || g.atoll}>
            {g.items.map((i) => (
              <option key={i.id} value={String(i.id)}>
                {i.name}
                {i.type !== 'Inhabited' ? ` (${i.type})` : ''}
              </option>
            ))}
          </optgroup>
        ))}
        <optgroup label="Not listed">
          <option value="other">Other (type the island name)</option>
        </optgroup>
      </select>
    </div>
  );
}
