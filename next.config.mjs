/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: { ignoreDuringBuilds: true },
  // Lucky draw page: /draw shows public/draw.html
  async rewrites() {
    return [{ source: '/draw', destination: '/draw.html' }];
  },
};

export default nextConfig;
