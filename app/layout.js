import './globals.css';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { getSession } from '@/lib/supabase/server';
const hasSupabaseConfig = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

export const metadata = {
  title: 'Eku Dhathuru — Travel together from Nellaidhoo',
  description:
    'Request a seat, travel together. Shared vessel trips from Hdh. Nellaidhoo to Kulhudhuffushi and nearby islands.',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0B2545',
};

// Sets day/night mode before the page is shown, so there is no flash
const themeScript = `
(function () {
  try {
    var saved = localStorage.getItem('theme');
    var dark = saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (dark) document.documentElement.classList.add('dark');
  } catch (e) {}
})();
`;

function SetupNotice() {
  return (
    <div className="container-page py-20">
      <div className="card mx-auto max-w-xl">
        <h1 className="text-2xl">Almost ready</h1>
        <p className="mt-2">The site can't find its Supabase keys.</p>
        <ol className="mt-4 list-decimal space-y-1 pl-5 text-sm">
          <li>In Vercel open the project → <strong>Settings → Environment Variables</strong>.</li>
          <li>
            Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> (values are in
            env-example.txt).
          </li>
          <li>Go to <strong>Deployments</strong> → the latest one → <strong>⋯ → Redeploy</strong>.</li>
        </ol>
      </div>
    </div>
  );
}

export default async function RootLayout({ children }) {
  if (!hasSupabaseConfig) {
    return (
      <html lang="en">
        <body>
          <SetupNotice />
        </body>
      </html>
    );
  }

  const { user, profile } = await getSession();

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-screen flex-col">
        <Header loggedIn={!!user} isAdmin={profile?.role === 'admin'} name={profile?.full_name} />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
