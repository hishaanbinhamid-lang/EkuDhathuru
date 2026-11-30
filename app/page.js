import { redirect } from 'next/navigation';
import { getSession } from '@/lib/supabase/server';
import RegisterForm from './RegisterForm';

export const metadata = { title: 'Create account — Eku Dhathuru' };

export default async function RegisterPage() {
  const { user } = await getSession();
  if (user) redirect('/my-trips');
  return (
    <div className="container-page flex justify-center py-12">
      <div className="w-full max-w-lg">
        <RegisterForm />
      </div>
    </div>
  );
}
