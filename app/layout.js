import './globals.css';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { getSession } from '@/lib/supabase/server';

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

export default async function RootLayout({ children }) {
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
