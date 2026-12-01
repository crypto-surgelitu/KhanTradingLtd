/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com', // Seed data (Phase 3)
      },
      {
        protocol: 'https',
        hostname: 'media.[DOMAIN]', // Cloudflare R2 (Phase 5)
      },
    ],
  },
};

export default nextConfig;