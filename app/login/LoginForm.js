'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { normalisePhone, errorMessage } from '@/lib/utils';

export default function LoginForm({ next }) {
  const router = useRouter();
  const [step, setStep] = useState('phone');
  const [phoneInput, setPhoneInput] = useState('');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  async function sendCode(e) {
    e?.preventDefault();
    setError('');
    setInfo('');
    const p = normalisePhone(phoneInput);
    if (!p) {
      setError('Please enter a valid 7-digit Maldives number (e.g. 7771234).');
      return;
    }
    setLoading(true);
    const { error } = await createClient().auth.signInWithOtp({ phone: p });
    setLoading(false);
    if (error) {
      setError(errorMessage(error));
      return;
    }
    setPhone(p);
    setStep('code');
    setInfo('We sent a 6-digit code to ' + p + '.');
  }

  async function verify(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    const supabase = createClient();
    const { data, error } = await supabase.auth.verifyOtp({ phone, token: code.trim(), type: 'sms' });
    if (error) {
      setLoading(false);
      setError('That code is not correct or has expired. Please try again.');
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
      <p className="muted mt-1 text-sm">Use your phone number. No password needed.</p>

      {error && <div className="alert-error mt-5">{error}</div>}
      {info && !error && <div className="alert-info mt-5">{info}</div>}

      {step === 'phone' ? (
        <form onSubmit={sendCode} className="mt-6 space-y-4">
          <div>
            <label className="label" htmlFor="phone">
              Phone number
            </label>
            <div className="flex">
              <span className="inline-flex items-center rounded-l-xl border border-r-0 border-slate-300 bg-slate-100 px-3 text-sm font-medium text-slate-600 dark:border-navy-600 dark:bg-navy-800 dark:text-slate-300">
                +960
              </span>
              <input
                id="phone"
                className="input !rounded-l-none"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="7771234"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                required
              />
            </div>
          </div>
          <button className="btn-primary w-full py-3" disabled={loading}>
            {loading ? 'Sending…' : 'Send code'}
          </button>
        </form>
      ) : (
        <form onSubmit={verify} className="mt-6 space-y-4">
          <div>
            <label className="label" htmlFor="code">
              6-digit code
            </label>
            <input
              id="code"
              className="input text-center text-2xl tracking-[0.5em]"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="••••••"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              required
            />
          </div>
          <button className="btn-primary w-full py-3" disabled={loading || code.length < 6}>
            {loading ? 'Checking…' : 'Verify and log in'}
          </button>
          <div className="flex justify-between text-sm">
            <button type="button" className="text-navy-600 hover:underline dark:text-sea-400" onClick={() => setStep('phone')}>
              Change number
            </button>
            <button type="button" className="text-navy-600 hover:underline dark:text-sea-400" onClick={sendCode} disabled={loading}>
              Resend code
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
