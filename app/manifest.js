export default function manifest() {
  return {
    name: 'Eku Dhathuru',
    short_name: 'Eku Dhathuru',
    description: 'Travel together from Hdh. Nellaidhoo',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#0B2545',
    icons: [
      { src: '/android-chrome-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/android-chrome-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
