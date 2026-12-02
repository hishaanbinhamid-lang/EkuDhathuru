import { redirect } from 'next/navigation';
import { getSession } from '@/lib/supabase/server';
import ProfileForm from './ProfileForm';
import ChangePassword from './ChangePassword';
import TelegramConnect from '@/components/TelegramConnect';
import StatusBadge from '@/components/StatusBadge';

export const metadata = { title: 'Profile — Eku Dhathuru' };

export default async function ProfilePage({ searchParams }) {
  const { supabase, user, profile } = await getSession();
  if (!user) redirect('/login?next=/profile');
  const setup = searchParams?.setup === '1';
  const { data: settings } = await supabase.from('settings').select('telegram_connected, telegram_bot_username').single();
  const next = typeof searchParams?.next === 'string' && searchParams.next.startsWith('/') ? searchParams.next : null;

  return (
    <div className="container-page flex justify-center py-12">
      <div className="w-full max-w-lg space-y-6">
        {!setup && profile?.status && (
          <div className="card flex items-center justify-between">
            <span className="text-sm font-medium">Account status</span>
            <StatusBadge status={'account_' + profile.status} />
          </div>
        )}
        <ProfileForm profile={profile} setup={setup} next={next} />
        {!setup && settings?.telegram_connected && (
          <TelegramConnect connected={!!profile?.telegram_chat_id} botUsername={settings.telegram_bot_username} />
        )}
        {!setup && <ChangePassword />}
      </div>
    </div>
  );
}
