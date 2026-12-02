'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { errorMessage } from '@/lib/utils';

export default function TelegramSettings({ settings, adminLinked }) {
  const router = useRouter();
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const bot = settings?.telegram_bot_username || 'EkuDhathuruBot';

  async function save(e) {
    e.preventDefault();
    setLoading(true);
    setMsg('');
    setError('');
    const { error } = await createClient().rpc('admin_set_telegram', { p_token: token.trim(), p_site_url: window.location.origin });
    setLoading(false);
    if (error) return setError(errorMessage(error));
    setToken('');
    setMsg('Bot connected. Now connect your own Telegram on your Profile page, then send a test message.');
    router.refresh();
  }

  async function test() {
    setLoading(true);
    setMsg('');
    setError('');
    const { error } = await createClient().rpc('admin_telegram_test');
    setLoading(false);
    if (error) return setError(errorMessage(error));
    setMsg('Test message sent. Check your Telegram.');
  }

  return (
    <div className="card space-y-4">
      <div>
        <h2 className="text-lg">Telegram notifications (@{bot})</h2>
        <p className="muted text-sm">
          Status:{' '}
          {settings?.telegram_connected ? (
            <strong className="text-emerald-600 dark:text-emerald-400">Bot connected</strong>
          ) : (
            <strong className="text-orange-600">Not connected yet</strong>
          )}
          {settings?.site_url && <> · Site: {settings.site_url}</>}
        </p>
      </div>
      {msg && <div className="alert-success">{msg}</div>}
      {error && <div className="alert-error">{error}</div>}

      <form onSubmit={save} className="space-y-2">
        <label className="label" htmlFor="tgtoken">
          {settings?.telegram_connected ? 'Change bot token' : 'Bot token from @BotFather'}
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id="tgtoken"
            type="password"
            autoComplete="off"
            className="input"
            placeholder="123456789:AAH…"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            required
          />
          <button className="btn-primary shrink-0" disabled={loading || token.trim().length < 20}>
            {loading ? 'Saving…' : 'Save & connect bot'}
          </button>
        </div>
        <p className="muted text-xs">
          The token is stored privately and never shown again. Saving also connects the bot to this site address. Do this from your
          main site address (your-site.vercel.app or your own domain).
        </p>
      </form>

      <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4 dark:border-navy-800">
        <button type="button" className="btn-secondary" onClick={test} disabled={loading || !settings?.telegram_connected}>
          Send test message to me
        </button>
        <span className="muted text-xs">
          {adminLinked
            ? 'Your Telegram is connected — you will get admin alerts.'
            : 'Connect your own Telegram on your Profile page to get admin alerts.'}
        </span>
      </div>
    </div>
  );
}
