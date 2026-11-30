'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import Logo from './Logo';
import ThemeToggle from './ThemeToggle';
import { createClient } from '@/lib/supabase/client';

export default function Header({ loggedIn, isAdmin, name }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  const links = [
    { href: '/', label: 'Home' },
    { href: '/request', label: 'Request a seat' },
    ...(loggedIn ? [{ href: '/my-trips', label: 'My Trips' }] : []),
    { href: '/how-it-works', label: 'How it works' },
    { href: '/contact', label: 'Contact' },
    ...(isAdmin ? [{ href: '/admin', label: 'Admin' }] : []),
  ];

  async function logout() {
    await createClient().auth.signOut();
    setOpen(false);
    router.push('/');
    router.refresh();
  }

  const isActive = (href) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-navy-800 dark:bg-navy-950/90">
      <div className="container-page flex h-16 items-center justify-between gap-3">
        <Link href="/" onClick={() => setOpen(false)}>
          <Logo />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={
                'rounded-lg px-3 py-2 text-sm font-medium transition ' +
                (isActive(l.href)
                  ? 'bg-navy-50 text-navy-800 dark:bg-navy-800 dark:text-white'
                  : 'text-slate-600 hover:text-navy-800 dark:text-slate-300 dark:hover:text-white')
              }
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <div className="hidden lg:block">
            {loggedIn ? (
              <div className="flex items-center gap-2">
                <Link href="/profile" className="max-w-[9rem] truncate text-sm font-medium text-slate-600 hover:text-navy-800 dark:text-slate-300">
                  {name || 'Profile'}
                </Link>
                <button onClick={logout} className="btn-secondary !py-2">
                  Log out
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link href="/register" className="btn-secondary !py-2">
                  Register
                </Link>
                <Link href="/login" className="btn-primary !py-2">
                  Log in
                </Link>
              </div>
            )}
          </div>
          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 dark:border-navy-600 lg:hidden"
            onClick={() => setOpen(!open)}
            aria-label="Menu"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
              {open ? <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" /> : <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />}
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-slate-200 bg-white dark:border-navy-800 dark:bg-navy-950 lg:hidden">
          <nav className="container-page flex flex-col py-3">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className={
                  'rounded-lg px-3 py-3 text-base font-medium ' +
                  (isActive(l.href) ? 'bg-navy-50 text-navy-800 dark:bg-navy-800 dark:text-white' : 'text-slate-700 dark:text-slate-200')
                }
              >
                {l.label}
              </Link>
            ))}
            <div className="mt-2 border-t border-slate-200 pt-3 dark:border-navy-800">
              {loggedIn ? (
                <div className="flex gap-2">
                  <Link href="/profile" onClick={() => setOpen(false)} className="btn-secondary flex-1">
                    Profile
                  </Link>
                  <button onClick={logout} className="btn-secondary flex-1">
                    Log out
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Link href="/register" onClick={() => setOpen(false)} className="btn-secondary flex-1">
                    Register
                  </Link>
                  <Link href="/login" onClick={() => setOpen(false)} className="btn-primary flex-1">
                    Log in
                  </Link>
                </div>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
