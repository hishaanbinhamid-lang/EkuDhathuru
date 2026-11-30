import { STATUS } from '@/lib/utils';

export default function StatusBadge({ status, className = '' }) {
  const s = STATUS[status] || { label: status, cls: 'bg-slate-100 text-slate-700' };
  return (
    <span className={'inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ' + s.cls + ' ' + className}>
      {s.label}
    </span>
  );
}
