'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  { href: '/admin', label: 'Dashboard' },
  { href: '/admin/demand', label: 'Demand' },
  { href: '/admin/requests', label: 'Requests' },
  { href: '/admin/trips', label: 'Trips' },
  { href: '/admin/payments', label: 'Payments' },
  { href: '/admin/refunds', label: 'Refunds' },
  { href: '/admin/vessels', label: 'Vessels' },
  { href: '/admin/travelers', label: 'Travelers' },
  { href: '/admin/settings', label: 'Settings' },
];

export default function AdminNav() {
  const pathname = usePathname();
  return (
    <nav className="no-print -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <div className="flex w-max gap-1 rounded-2xl border border-slate-200 bg-white p-1 dark:border-navy-700 dark:bg-navy-900">
        {LINKS.map((l) => {
          const active = l.href === '/admin' ? pathname === '/admin' : pathname.startsWith(l.href);
          return (
            <Link
              key={l.href}
              href={l.href}
              className={
                'whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition ' +
                (active
                  ? 'bg-navy-800 text-white dark:bg-sea-500 dark:text-navy-950'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-navy-800')
              }
            >
              {l.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
