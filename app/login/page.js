import LoginForm from './LoginForm';

export const metadata = { title: 'Log in — Eku Dhathuru' };

export default function LoginPage({ searchParams }) {
  const next = typeof searchParams?.next === 'string' && searchParams.next.startsWith('/') ? searchParams.next : '/my-trips';
  return (
    <div className="container-page flex justify-center py-12">
      <div className="w-full max-w-md">
        <LoginForm next={next} registered={searchParams?.registered === '1'} />
      </div>
    </div>
  );
}
