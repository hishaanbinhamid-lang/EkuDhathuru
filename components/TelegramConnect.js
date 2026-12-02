'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { errorMessage } from '@/lib/utils';

function TelegramIcon({ className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M9.04 15.47 8.9 19.5c.4 0 .58-.17.79-.38l1.9-1.82 3.94 2.88c.72.4 1.24.19 1.43-.67l2.6-12.18c.25-1.08-.4-1.5-1.1-1.25L3.13 11.9c-1.04.4-1.03.98-.18 1.24l3.92 1.22 9.1-5.74c.43-.28.82-.12.5.16z" />
    </svg>
  );
}

// variant "card" for the Profile page, "banner" for My Trips
export default function TelegramConnect({ connected, botUsername = 'EkuDhathuruBot', variant = 'card' }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState('');

  async function connect() {
    setLoading(true);
    setError('');
    // Open the tab first so phones don't block it as a pop-up
    const win = window.open('about:blank', '_blank');
    const { data: code, error } = await createClient().rpc('telegram_link_code');
    setLoading(false);
    if (error) {
      win?.close();
      return setError(errorMessage(error));
    }
    const url = `https://t.me/${botUsername}?start=${code}`;
    if (win) win.location.href = url;
    else window.location.href = url;
    setWaiting(true);
  }

  async function disconnect() {
    setLoading(true);
    setError('');
    const { error } = await createClient().rpc('telegram_unlink');
    setLoading(false);
    if (error) return setError(errorMessage(error));
    router.refresh();
  }

  if (variant === 'banner') {
    if (connected) return null;
    return (
      <div className="flex flex-col gap-3 rounded-2xl border border-sky-200 bg-sky-50 p-4 dark:border-sky-500/30 dark:bg-sky-500/10 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#229ED9] text-white">
            <TelegramIcon />
          </span>
          <div>
            <p className="font-semibold text-sky-900 dark:text-sky-100">Get trip updates on Telegram</p>
            <p className="text-sm text-sky-800 dark:text-sky-200">
              We'll message you when your trip is arranged, your seat is confirmed, or anything changes.
            </p>
          </div>
        </div>
        {waiting ? (
          <button type="button" className="btn-secondary shrink-0" onClick={() => router.refresh()}>
            I pressed Start — refresh
          </button>
        ) : (
          <button type="button" className="btn shrink-0 bg-[#229ED9] text-white hover:bg-[#1c8cc2]" onClick={connect} disabled={loading}>
            <TelegramIcon className="h-4 w-4" /> {loading ? 'Opening…' : 'Connect Telegram'}
          </button>
        )}
        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>
    );
  }

  return (
    <div className="card space-y-3 p-6 sm:p-8">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#229ED9] text-white">
          <TelegramIcon />
        </span>
        <div>
          <h2 className="text-lg">Telegram notifications</h2>
          <p className="muted text-sm">
            {connected ? 'Connected. Updates are sent to your Telegram.' : 'Get a message on Telegram whenever your trip changes.'}
          </p>
        </div>
      </div>
      {error && <div className="alert-error">{error}</div>}
      {connected ? (
        <button type="button" className="btn-secondary" onClick={disconnect} disabled={loading}>
          {loading ? 'Disconnecting…' : 'Disconnect Telegram'}
        </button>
      ) : waiting ? (
        <div className="space-y-2">
          <p className="alert-info">
            Telegram opened. Press <strong>Start</strong> in the chat with @{botUsername}, then come back here.
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-primary" onClick={() => router.refresh()}>I pressed Start — refresh</button>
            <button type="button" className="btn-secondary" onClick={connect} disabled={loading}>Open Telegram again</button>
          </div>
        </div>
      ) : (
        <button type="button" className="btn w-full bg-[#229ED9] py-3 text-white hover:bg-[#1c8cc2] sm:w-auto" onClick={connect} disabled={loading}>
          <TelegramIcon className="h-4 w-4" /> {loading ? 'Opening…' : 'Connect Telegram'}
        </button>
      )}
      <p className="muted text-xs">You need the Telegram app. To stop messages any time, send /stop to @{botUsername}.</p>
    </div>
  );
}
