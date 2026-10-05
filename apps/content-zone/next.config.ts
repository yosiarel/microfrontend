import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  transpilePackages: ['@cheerfully/shared', '@cheerfully/domains'],
  assetPrefix: '/content-zone',
  experimental: {
    // See apps/shop-zone/next.config.ts: the main zone's `rewrites()` cannot
    // upgrade this zone's HMR WebSocket, and the React debug channel rides on
    // that socket, which would leave the initial RSC stream suspended forever
    // (endless skeleton, no client requests) when the page is served via the
    // main zone in development.
    reactDebugChannel: false,
  },
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
      {
        protocol: "https",
        hostname: "via.placeholder.com",
      },
    ],
  },
};

export default withNextIntl(nextConfig);
