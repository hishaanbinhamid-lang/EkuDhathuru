import { createClient } from '@/lib/supabase/server';

export const metadata = { title: 'Contact — Eku Dhathuru' };

export default async function ContactPage() {
  const { data: s } = await createClient().from('settings').select('contact_number').single();
  const num = s?.contact_number || '7437779';
  const intl = '960' + num.replace(/\D/g, '').slice(-7);

  return (
    <div className="container-page py-10">
      <div className="mx-auto max-w-xl text-center">
        <h1 className="text-3xl">Contact us</h1>
        <p className="muted mt-2">Questions about a trip or payment? Get in touch.</p>
        <div className="card mt-8">
          <p className="muted text-sm uppercase tracking-wide">Phone</p>
          <p className="mt-1 text-4xl font-extrabold text-navy-800 dark:text-white">{num}</p>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <a href={'tel:+' + intl} className="btn-primary py-3">Call</a>
            <a href={'viber://chat?number=%2B' + intl} className="btn-secondary py-3">Viber</a>
            <a href={'https://wa.me/' + intl} target="_blank" rel="noreferrer" className="btn-secondary py-3">WhatsApp</a>
          </div>
        </div>
        <p className="muted mt-6 text-sm">Eku Dhathuru · Hdh. Nellaidhoo, Maldives</p>
      </div>
    </div>
  );
}
