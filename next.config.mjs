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
        hostname: '*.supabase.co', // Supabase Storage — vehicle & trade-in photos
      },
    ],
  },
  serverActions: {
    bodySizeLimit: '2mb', // Safety net; trade-in photos now upload direct-to-bucket (Phase 2b)
  },
  experimental: {
    optimizePackageImports: ['lucide-react', 'react-icons/tb', '@upstash/ratelimit'],
  },
};

export default nextConfig;