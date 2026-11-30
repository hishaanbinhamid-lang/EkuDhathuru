import { redirect } from 'next/navigation';
import { getSession } from '@/lib/supabase/server';
import AdminNav from './AdminNav';

export const metadata = { title: 'Admin — Eku Dhathuru' };

export default async function AdminLayout({ children }) {
  const { user, profile } = await getSession();
  if (!user) redirect('/login?next=/admin');
  if (profile?.role !== 'admin') redirect('/');

  return (
    <div className="container-page py-6">
      <AdminNav />
      <div className="mt-6">{children}</div>
    </div>
  );
}
