import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
import { buildZoneRewrites } from '@cheerfully/shared/lib/zone-routes';

const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
  transpilePackages: ['@cheerfully/shared', '@cheerfully/domains'],
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
      },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
      },
      {
        protocol: 'https',
        hostname: 'via.placeholder.com',
      },
    ],
  },
  async rewrites() {
    // Zone map lives in packages/shared/src/lib/zones.ts so the rewrites, the
    // per-zone middleware ownership checks, and client-side link routing agree.
    return buildZoneRewrites();
  },
};

export default withNextIntl(nextConfig);
