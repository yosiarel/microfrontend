/**
 * Zone identity and connectivity.
 *
 * Route ownership deliberately lives in `zone-routes.ts`: this file changes
 * when a zone moves or is deployed differently, that one changes when the
 * product adds or moves a path.
 */

export type ZoneKey = 'main' | 'shop' | 'content' | 'admin';

export interface ZoneDefinition {
  key: ZoneKey;
  /** `assetPrefix` from the zone's next.config.ts (empty for the main zone). */
  assetPrefix: string;
  /** Env var that overrides the zone origin outside local development. */
  originEnvVar: string;
  /** Local development origin, used when the env var is absent. */
  devOrigin: string;
}

export const ZONES: Record<ZoneKey, ZoneDefinition> = {
  main: {
    key: 'main',
    assetPrefix: '',
    originEnvVar: 'MAIN_ZONE_URL',
    devOrigin: 'http://localhost:3000',
  },
  shop: {
    key: 'shop',
    assetPrefix: '/shop-zone',
    originEnvVar: 'SHOP_ZONE_URL',
    devOrigin: 'http://localhost:3001',
  },
  content: {
    key: 'content',
    assetPrefix: '/content-zone',
    originEnvVar: 'CONTENT_ZONE_URL',
    devOrigin: 'http://localhost:3002',
  },
  admin: {
    key: 'admin',
    assetPrefix: '/admin-zone',
    originEnvVar: 'ADMIN_ZONE_URL',
    devOrigin: 'http://localhost:3003',
  },
};

/** Zones reachable through the public origin; the main zone serves its own routes. */
export const ROUTED_ZONES: ZoneKey[] = ['shop', 'content', 'admin'];

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '');
}

/** Origin of a zone: `*_ZONE_URL` when set, otherwise the local development default. */
export function resolveZoneOrigin(
  zone: ZoneKey,
  env: Record<string, string | undefined> = typeof process !== 'undefined' ? process.env : {}
): string {
  const definition = ZONES[zone];
  const configured = env[definition.originEnvVar];

  return trimTrailingSlash(configured || definition.devOrigin);
}
