import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white dark:border-navy-800 dark:bg-navy-900">
      <div className="container-page flex flex-col gap-4 py-8 text-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-bold text-navy-800 dark:text-white">Eku Dhathuru</p>
          <p className="muted">Travel together from Hdh. Nellaidhoo.</p>
        </div>
        <div className="flex flex-wrap gap-4 text-slate-600 dark:text-slate-300">
          <Link href="/request" className="hover:underline">Request a seat</Link>
          <Link href="/how-it-works" className="hover:underline">How it works</Link>
          <Link href="/contact" className="hover:underline">Contact</Link>
        </div>
        <p className="muted">© {new Date().getFullYear()} Eku Dhathuru</p>
      </div>
    </footer>
  );
}
