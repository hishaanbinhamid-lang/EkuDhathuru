import { redirect } from 'next/navigation';
import { getSession } from '@/lib/supabase/server';
import ProfileForm from './ProfileForm';
import ChangePassword from './ChangePassword';
import StatusBadge from '@/components/StatusBadge';

export const metadata = { title: 'Profile — Eku Dhathuru' };

export default async function ProfilePage({ searchParams }) {
  const { user, profile } = await getSession();
  if (!user) redirect('/login?next=/profile');
  const setup = searchParams?.setup === '1';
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
        {!setup && <ChangePassword />}
      </div>
    </div>
  );
}
