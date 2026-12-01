'use client';

import { useEffect, useState } from 'react';
import { buildMessage, MESSAGE_LABELS } from '@/lib/messages';

// Admin-only: shows a ready-made SMS for the traveler with Copy and Open SMS buttons.
// ctx comes from messageCtx(); statuses lets the admin pick other templates.
export default function MessageButton({ ctx, status, statuses, label = 'Message', className = '' }) {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState(status || ctx?.status || 'waiting');
  const [text, setText] = useState('');
  const [copied, setCopied] = useState(false);

  const options = statuses || Object.keys(MESSAGE_LABELS).filter((k) => !k.startsWith('account_'));

  useEffect(() => {
    if (open) setText(buildMessage(current, ctx, window.location.origin));
  }, [open, current, ctx]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const el = document.getElementById('draft-message-text');
      el?.select();
      document.execCommand('copy');
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const digits = String(ctx?.phone || '').replace(/\D/g, '');
  const smsNumber = digits.length === 7 ? '+960' + digits : digits ? '+' + digits : '';
  const smsHref = `sms:${smsNumber}?&body=${encodeURIComponent(text)}`;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={'inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-navy-600 hover:underline dark:text-sea-400 ' + className}
        title="Draft SMS to the traveler"
      >
        💬 {label}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setOpen(false)}>
          <div className="card w-full max-w-lg space-y-3 !p-5 text-left" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg">Message to {ctx?.name}</h3>
                <p className="muted text-xs">{smsNumber || 'No phone number'} · only you can see this draft</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="text-2xl leading-none text-slate-500" aria-label="Close">
                ×
              </button>
            </div>
            <div>
              <label className="label">Message type</label>
              <select className="input" value={current} onChange={(e) => setCurrent(e.target.value)}>
                {options.map((k) => (
                  <option key={k} value={k}>
                    {MESSAGE_LABELS[k] || k}
                    {k === (status || ctx?.status) ? ' (current status)' : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Message (you can edit before copying)</label>
              <textarea id="draft-message-text" rows={7} className="input text-sm" value={text} onChange={(e) => setText(e.target.value)} />
              <p className="muted mt-1 text-xs">{text.length} characters</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="btn-primary" onClick={copy}>
                {copied ? '✓ Copied' : 'Copy message'}
              </button>
              <a href={smsHref} className="btn-secondary">Open in SMS</a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
