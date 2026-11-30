import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="container-page py-20 text-center">
      <h1 className="text-4xl">Page not found</h1>
      <p className="muted mt-2">The page you're looking for doesn't exist.</p>
      <Link href="/" className="btn-primary mt-6">Go home</Link>
    </div>
  );
}
