'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { errorMessage } from '@/lib/utils';

export default function ProfileForm({ profile, setup, next }) {
  const router = useRouter();
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [address, setAddress] = useState(profile?.address || '');
  const [contact, setContact] = useState(profile?.contact_number || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  async function save(e) {
    e.preventDefault();
    setError('');
    setSaved(false);
    if (!/^\d{7,15}$/.test(contact.replace(/\s/g, ''))) {
      setError('Please enter a valid contact number.');
      return;
    }
    setLoading(true);
    const { error } = await createClient()
      .from('profiles')
      .update({ full_name: fullName.trim(), address: address.trim(), contact_number: contact.replace(/\s/g, '') })
      .eq('id', profile.id);
    setLoading(false);
    if (error) {
      setError(errorMessage(error));
      return;
    }
    if (setup || next) {
      router.push(next || '/request');
      router.refresh();
    } else {
      setSaved(true);
      router.refresh();
    }
  }

  return (
    <form onSubmit={save} className="card space-y-4 p-6 sm:p-8">
      <div>
        <h1 className="text-2xl">{setup ? 'Welcome! Tell us about you' : 'Your profile'}</h1>
        <p className="muted mt-1 text-sm">
          {setup ? 'We need these details for the vessel passenger list.' : 'Logged in as ' + (profile?.email || (profile?.phone ? '+' + profile.phone : ''))}
        </p>
      </div>
      {error && <div className="alert-error">{error}</div>}
      {saved && <div className="alert-success">Profile saved.</div>}
      <div>
        <label className="label" htmlFor="name">Full name</label>
        <input id="name" className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} required autoComplete="name" />
      </div>
      <div>
        <label className="label" htmlFor="address">Address</label>
        <input
          id="address"
          className="input"
          placeholder="House name, island"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          required
        />
      </div>
      <div>
        <label className="label" htmlFor="contact">Contact number</label>
        <input
          id="contact"
          className="input"
          type="tel"
          inputMode="numeric"
          value={contact}
          onChange={(e) => setContact(e.target.value)}
          required
        />
      </div>
      <button className="btn-primary w-full py-3" disabled={loading}>
        {loading ? 'Saving…' : setup ? 'Continue' : 'Save'}
      </button>
    </form>
  );
}
