'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { errorMessage, normalisePhone, toLoginEmail } from '@/lib/utils';

export default function RegisterForm() {
  const router = useRouter();
  const [form, setForm] = useState({ fullName: '', phone: '', address: '', contact: '', password: '', confirm: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    const phone = normalisePhone(form.phone);
    if (!phone || !phone.startsWith('+960')) return setError('Please enter a valid 7-digit Maldives phone number.');
    if (form.password.length < 6) return setError('Password must be at least 6 characters.');
    if (form.password !== form.confirm) return setError('The two passwords do not match.');

    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.rpc('register_traveler', {
      p_phone: phone,
      p_password: form.password,
      p_full_name: form.fullName.trim(),
      p_address: form.address.trim(),
      p_contact: form.contact.trim() || phone.slice(-7),
    });
    if (error) {
      setLoading(false);
      return setError(errorMessage(error));
    }
    // Log straight in
    const { error: loginErr } = await supabase.auth.signInWithPassword({
      email: toLoginEmail(phone),
      password: form.password,
    });
    setLoading(false);
    if (loginErr) {
      router.push('/login?registered=1');
      return;
    }
    router.push('/my-trips?welcome=1');
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="card space-y-4 p-6 sm:p-8">
      <div>
        <h1 className="text-2xl">Create an account</h1>
        <p className="muted mt-1 text-sm">
          After you register, we'll check and approve your account. Then you can request seats.
        </p>
      </div>
      {error && <div className="alert-error">{error}</div>}
      <div>
        <label className="label" htmlFor="fullName">Full name</label>
        <input id="fullName" className="input" value={form.fullName} onChange={set('fullName')} required autoComplete="name" />
      </div>
      <div>
        <label className="label" htmlFor="phone">Phone number (used to log in)</label>
        <div className="flex">
          <span className="inline-flex items-center rounded-l-xl border border-r-0 border-slate-300 bg-slate-100 px-3 text-sm font-medium text-slate-600 dark:border-navy-600 dark:bg-navy-800 dark:text-slate-300">
            +960
          </span>
          <input
            id="phone"
            className="input !rounded-l-none"
            type="tel"
            inputMode="numeric"
            placeholder="7771234"
            value={form.phone}
            onChange={set('phone')}
            required
            autoComplete="tel-national"
          />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="address">Address</label>
        <input id="address" className="input" placeholder="House name, island" value={form.address} onChange={set('address')} required />
      </div>
      <div>
        <label className="label" htmlFor="contact">Contact number <span className="muted font-normal">(if different from phone)</span></label>
        <input id="contact" className="input" type="tel" inputMode="numeric" value={form.contact} onChange={set('contact')} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input id="password" className="input" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} required minLength={6} />
        </div>
        <div>
          <label className="label" htmlFor="confirm">Confirm password</label>
          <input id="confirm" className="input" type="password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} required minLength={6} />
        </div>
      </div>
      <button className="btn-primary w-full py-3" disabled={loading}>
        {loading ? 'Creating account…' : 'Create account'}
      </button>
      <p className="text-center text-sm">
        Already have an account?{' '}
        <Link href="/login" className="font-semibold text-navy-700 hover:underline dark:text-sea-400">Log in</Link>
      </p>
    </form>
  );
}
