'use client';

import { useEffect, useRef, useState } from 'react';

// Share a page: uses the phone's share sheet when available, otherwise a small menu.
export default function ShareButton({ path, title = 'Eku Dhathuru', text = '', className = 'btn-secondary', label = 'Share' }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [url, setUrl] = useState('');
  const ref = useRef(null);

  useEffect(() => {
    setUrl(window.location.origin + path);
  }, [path]);

  useEffect(() => {
    if (!open) return;
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch (e) {
        if (e?.name === 'AbortError') return;
      }
    }
    setOpen(!open);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt('Copy this link:', url);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const msg = encodeURIComponent((text ? text + ' ' : '') + url);

  return (
    <div ref={ref} className="relative inline-block">
      <button type="button" onClick={share} className={className}>
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" />
          <path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
        </svg>
        {label}
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-2 w-52 overflow-hidden rounded-xl border border-slate-200 bg-white text-sm shadow-lg dark:border-navy-700 dark:bg-navy-900">
          <button type="button" onClick={copy} className="block w-full px-4 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-navy-800">
            {copied ? '✓ Link copied' : '🔗 Copy link'}
          </button>
          <a href={'https://wa.me/?text=' + msg} target="_blank" rel="noreferrer" className="block px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-navy-800">
            WhatsApp
          </a>
          <a href={'viber://forward?text=' + msg} className="block px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-navy-800">
            Viber
          </a>
          <a
            href={'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url)}
            target="_blank"
            rel="noreferrer"
            className="block px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-navy-800"
          >
            Facebook
          </a>
        </div>
      )}
    </div>
  );
}
