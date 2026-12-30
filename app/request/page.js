import { redirect } from 'next/navigation';
import { getSession } from '@/lib/supabase/server';
import RequestForm from './RequestForm';
import ApprovalNotice from '@/components/ApprovalNotice';

export const metadata = { title: 'Request a seat — Eku Dhathuru' };

export default async function RequestPage({ searchParams }) {
  const { supabase, user, profile } = await getSession();
  if (!user) redirect('/login?next=/request');
  if (!profile?.full_name || !profile?.address) redirect('/profile?setup=1&next=/request');

  if (profile.status !== 'approved') {
    const { data: s } = await supabase.from('settings').select('contact_number').single();
    return (
      <div className="container-page py-10">
        <div className="mx-auto max-w-2xl space-y-4">
          <h1 className="text-2xl sm:text-3xl">Request a seat</h1>
          <ApprovalNotice status={profile.status} contact={s?.contact_number} />
        </div>
      </div>
    );
  }

  const { data: islands } = await supabase
    .from('islands')
    .select('id, name, atoll, type, sort_order')
    .eq('active', true)
    .order('sort_order')
    .order('name');

  const { data: settings } = await supabase.from('settings').select('origins').single();
  const initial = {
    origin: typeof searchParams?.origin === 'string' ? searchParams.origin : '',
    island: typeof searchParams?.island === 'string' ? searchParams.island : '',
    other: typeof searchParams?.other === 'string' ? searchParams.other : '',
    date: typeof searchParams?.date === 'string' ? searchParams.date : '',
    kind: searchParams?.kind === 'fishing' ? 'fishing' : '',
  };

  return (
    <div className="container-page py-10">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-2xl sm:text-3xl">Request a seat</h1>
        <p className="muted mt-1">Travel to an island or join a group fishing trip. We arrange the boat when enough people join.</p>
        <RequestForm islands={islands || []} userId={user.id} initial={initial} origins={settings?.origins || undefined} />
      </div>
    </div>
  );
}
