'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { toLoginEmail } from '@/lib/utils';

export default function LoginForm({ next, registered }) {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function login(e) {
    e.preventDefault();
    setError('');
    const email = toLoginEmail(identifier);
    if (!email) {
      setError('Please enter your 7-digit phone number (e.g. 7771234).');
      return;
    }
    setLoading(true);
    const supabase = createClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setLoading(false);
      setError('Phone number or password is not correct.');
      return;
    }
    const { data: profile } = await supabase.from('profiles').select('full_name, address').eq('id', data.user.id).single();
    setLoading(false);
    if (!profile?.full_name || !profile?.address) {
      router.push('/profile?setup=1&next=' + encodeURIComponent(next));
    } else {
      router.push(next);
    }
    router.refresh();
  }

  return (
    <div className="card p-6 sm:p-8">
      <h1 className="text-2xl">Log in</h1>
      <p className="muted mt-1 text-sm">Use the phone number and password you registered with.</p>

      {registered && (
        <div className="alert-success mt-5">
          Account created! You can log in now. You'll be able to request seats once your account is approved.
        </div>
      )}
      {error && <div className="alert-error mt-5">{error}</div>}

      <form onSubmit={login} className="mt-6 space-y-4">
        <div>
          <label className="label" htmlFor="identifier">Phone number <span className="muted font-normal">(admin: email)</span></label>
          <input
            id="identifier"
            className="input"
            type="text"
            inputMode="tel"
            autoComplete="username"
            placeholder="7771234"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <div className="relative">
            <input
              id="password"
              className="input pr-16"
              type={show ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              onClick={() => setShow(!show)}
              className="absolute inset-y-0 right-3 text-xs font-semibold text-navy-600 dark:text-sea-400"
            >
              {show ? 'Hide' : 'Show'}
            </button>
          </div>
        </div>
        <button className="btn-primary w-full py-3" disabled={loading}>
          {loading ? 'Logging in…' : 'Log in'}
        </button>
      </form>

      <div className="mt-6 space-y-2 text-center text-sm">
        <p>
          New here?{' '}
          <Link href="/register" className="font-semibold text-navy-700 hover:underline dark:text-sea-400">
            Create an account
          </Link>
        </p>
        <p className="muted">Forgot your password? Contact us and we'll set a new one for you.</p>
      </div>
    </div>
  );
}
