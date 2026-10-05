import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  transpilePackages: ['@cheerfully/shared', '@cheerfully/domains'],
  assetPrefix: '/shop-zone',
  experimental: {
    // In development this zone is served through the main zone's `rewrites()`,
    // and Next's HTTP rewrite proxy cannot upgrade the HMR WebSocket. The
    // React debug channel is delivered over that socket, so the initial RSC
    // stream would stay suspended forever: no hydration, no client requests,
    // just an endless skeleton. The debug channel is a dev-only convenience,
    // so it is disabled here and the page hydrates normally.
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
