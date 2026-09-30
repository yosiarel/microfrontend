import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin();

const SHOP_ZONE_URL = process.env.SHOP_ZONE_URL ?? 'http://localhost:3001';
const CONTENT_ZONE_URL = process.env.CONTENT_ZONE_URL ?? 'http://localhost:3002';
const ADMIN_ZONE_URL = process.env.ADMIN_ZONE_URL ?? 'http://localhost:3003';

const nextConfig: NextConfig = {
  transpilePackages: ['@cheerfully/shared'],
  async rewrites() {
    return [
      // Zone static assets must be routed before application pages.
      {
        source: '/shop-zone/_next/:path*',
        destination: `${SHOP_ZONE_URL}/shop-zone/_next/:path*`,
      },
      {
        source: '/content-zone/_next/:path*',
        destination: `${CONTENT_ZONE_URL}/content-zone/_next/:path*`,
      },
      {
        source: '/admin-zone/_next/:path*',
        destination: `${ADMIN_ZONE_URL}/admin-zone/_next/:path*`,
      },

      // SHOP ZONE
      {
        source: '/:locale(en|id)/shop',
        destination: `${SHOP_ZONE_URL}/:locale/shop`,
      },
      {
        source: '/:locale(en|id)/shop/:path*',
        destination: `${SHOP_ZONE_URL}/:locale/shop/:path*`,
      },
      {
        source: '/:locale(en|id)/cart',
        destination: `${SHOP_ZONE_URL}/:locale/cart`,
      },
      {
        source: '/:locale(en|id)/checkout/:path*',
        destination: `${SHOP_ZONE_URL}/:locale/checkout/:path*`,
      },

      // CONTENT ZONE
      {
        source: '/:locale(en|id)/blog',
        destination: `${CONTENT_ZONE_URL}/:locale/blog`,
      },
      {
        source: '/:locale(en|id)/blog/:path*',
        destination: `${CONTENT_ZONE_URL}/:locale/blog/:path*`,
      },
      {
        source: '/:locale(en|id)/faq',
        destination: `${CONTENT_ZONE_URL}/:locale/faq`,
      },
      {
        source: '/:locale(en|id)/contact',
        destination: `${CONTENT_ZONE_URL}/:locale/contact`,
      },
      {
        source: '/:locale(en|id)/testimonials',
        destination: `${CONTENT_ZONE_URL}/:locale/testimonials`,
      },

      // ADMIN ZONE
      {
        source: '/:locale(en|id)/admin',
        destination: `${ADMIN_ZONE_URL}/:locale/admin`,
      },
      {
        source: '/:locale(en|id)/admin/:path*',
        destination: `${ADMIN_ZONE_URL}/:locale/admin/:path*`,
      }
    ];
  },
};

export default withNextIntl(nextConfig);
