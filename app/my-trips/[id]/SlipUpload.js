'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { errorMessage } from '@/lib/utils';

const MAX = 5 * 1024 * 1024;

export default function SlipUpload({ requestId, userId }) {
  const router = useRouter();
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function pick(e) {
    setError('');
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > MAX) {
      setError('File is too big. Maximum size is 5 MB.');
      return;
    }
    setFile(f);
    setPreview(f.type.startsWith('image/') ? URL.createObjectURL(f) : '');
  }

  async function upload() {
    if (!file) return;
    setLoading(true);
    setError('');
    const supabase = createClient();
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
    const path = `${userId}/${requestId}-${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage.from('slips').upload(path, file, { contentType: file.type });
    if (upErr) {
      setLoading(false);
      setError(errorMessage(upErr));
      return;
    }
    const { error: rpcErr } = await supabase.rpc('submit_slip', { p_request_id: requestId, p_slip_path: path });
    setLoading(false);
    if (rpcErr) {
      setError(errorMessage(rpcErr));
      return;
    }
    router.refresh();
  }

  return (
    <div className="mt-4 space-y-3">
      {error && <div className="alert-error">{error}</div>}
      <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 p-6 text-center transition hover:border-navy-400 dark:border-navy-600">
        <svg viewBox="0 0 24 24" className="h-8 w-8 text-navy-500 dark:text-sea-400" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 16V4M7 9l5-5 5 5M4 20h16" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="mt-2 text-sm font-semibold">{file ? file.name : 'Tap to choose slip (photo or PDF)'}</span>
        <span className="muted text-xs">JPG, PNG or PDF · max 5 MB</span>
        <input type="file" accept="image/*,application/pdf" className="sr-only" onChange={pick} />
      </label>
      {preview && <img src={preview} alt="Slip preview" className="max-h-64 rounded-xl border border-slate-200 dark:border-navy-700" />}
      <button type="button" className="btn-primary w-full py-3" disabled={!file || loading} onClick={upload}>
        {loading ? 'Uploading…' : 'Upload slip'}
      </button>
    </div>
  );
}
