'use client';

/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import RegisterForm from '@/app/register/RegisterForm';

// Click areas over the buttons drawn in the banner image (2400 × 1256)
const BOOK_AREA = { left: '5%', top: '53.8%', width: '19%', height: '9.9%' };
const SIGNUP_AREA = { left: '24.6%', top: '54.9%', width: '13.75%', height: '7.6%' };

export default function HeroBanner({ loggedIn }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  function signup() {
    if (loggedIn) router.push('/my-trips');
    else setOpen(true);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <section className="bg-[#0d3b50]">
      <div className="relative w-full">
        <picture>
          <source srcSet="/hero.webp" type="image/webp" />
          <img
            src="/hero.png"
            alt="Eku Dhathuru — Going island-hopping? Go together. Pick your island, join a group from Nellaidhoo and share the boat. More travellers, lower fare."
            width={2400}
            height={1256}
            className="block h-auto w-full"
          />
        </picture>

        {/* Buttons that sit on top of the ones in the picture */}
        <Link
          href="/request"
          aria-label="Book your seat"
          className="absolute hidden rounded-full outline-none ring-white/70 transition hover:bg-white/10 focus-visible:ring-4 sm:block"
          style={BOOK_AREA}
        />
        <button
          type="button"
          onClick={signup}
          aria-label="Sign up now"
          className="absolute hidden rounded-xl outline-none ring-white/70 transition hover:bg-white/10 focus-visible:ring-4 sm:block"
          style={SIGNUP_AREA}
        />
      </div>

      {/* On small phones the picture buttons are tiny, so show real buttons too */}
      <div className="flex gap-3 px-4 pb-6 pt-2 sm:hidden">
        <Link href="/request" className="btn flex-1 rounded-full bg-[#FF7A59] py-3 text-base text-[#0d3b50]">
          Book your seat
        </Link>
        <button type="button" onClick={signup} className="btn flex-1 rounded-full border border-white/40 py-3 text-base text-white">
          Sign-up Now!
        </button>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm sm:items-center"
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Create an account"
        >
          <div className="relative my-8 w-full max-w-lg" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-xl text-slate-600 hover:bg-slate-200 dark:bg-navy-800 dark:text-slate-200"
            >
              ×
            </button>
            <RegisterForm />
          </div>
        </div>
      )}
    </section>
  );
}
