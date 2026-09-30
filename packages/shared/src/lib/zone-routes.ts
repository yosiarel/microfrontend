/**
 * Route ownership: which public path prefix belongs to which zone.
 *
 * This module is the single place where route literals live, and it is consumed
 * by three runtimes that have to agree:
 * - `ZoneAwareLink` / `navigateByZone` for client-side routing decisions,
 * - each zone's `proxy.ts` for route ownership validation,
 * - `apps/main-zone/next.config.ts` for the gateway rewrites.
 *
 * Zone identity and origins live in `zones.ts` instead: that file changes for
 * deployment reasons, this one changes when the product adds or moves a path.
 */

import { ROUTED_ZONES, ZONES, resolveZoneOrigin, type ZoneKey } from './zones';

export type RouteZone = ZoneKey | 'external';

export interface ZoneRoute {
  /** Public path prefix, without the locale segment. */
  prefix: string;
  zone: ZoneKey;
}

export interface ZoneRewrite {
  source: string;
  destination: string;
}

export const LOCALES = ['id', 'en'] as const;

export const LOCALE_PATTERN = `(${LOCALES.join('|')})`;

/**
 * Ordered table: the first prefix that matches wins, so precedence is data
 * rather than the order of `if` statements. The main zone needs no entry here —
 * it is the default owner of every path not claimed by another zone.
 */
export const ZONE_ROUTES: ZoneRoute[] = [
  { prefix: '/shop', zone: 'shop' },
  { prefix: '/cart', zone: 'shop' },
  { prefix: '/checkout', zone: 'shop' },
  { prefix: '/wishlist', zone: 'shop' },
  { prefix: '/blog', zone: 'content' },
  { prefix: '/faq', zone: 'content' },
  { prefix: '/contact', zone: 'content' },
  { prefix: '/testimonials', zone: 'content' },
  { prefix: '/admin', zone: 'admin' },
];

const EXTERNAL_URL_PATTERN = /^(https?:|mailto:|tel:|\/\/)/i;
const LOCALE_PREFIX_PATTERN = new RegExp(`^/(${LOCALES.join('|')})(?=/|$)`);

/** True for links that leave the application entirely. */
export function isExternalUrl(value: string): boolean {
  return EXTERNAL_URL_PATTERN.test(value);
}

/** Strips hash/query from a link value so it can be matched as a pathname. */
export function getPathname(value: string): string {
  if (isExternalUrl(value)) {
    return value;
  }

  return value.split(/[?#]/, 1)[0] || '/';
}

/** Removes a leading `/(id|en)` segment, returning `/` when nothing is left. */
export function stripLocale(pathname: string): string {
  return pathname.replace(LOCALE_PREFIX_PATTERN, '') || '/';
}

function matchesPrefix(pathnameWithoutLocale: string, prefix: string): boolean {
  return pathnameWithoutLocale === prefix || pathnameWithoutLocale.startsWith(`${prefix}/`);
}

/** True when `pathname` belongs to the zone, ignoring the locale segment. */
export function isOwnedByZone(zone: ZoneKey, pathname: string): boolean {
  const pathnameWithoutLocale = stripLocale(getPathname(pathname));

  return ZONE_ROUTES.some(
    (route) => route.zone === zone && matchesPrefix(pathnameWithoutLocale, route.prefix)
  );
}

/** Resolves which zone owns a pathname (or that the link points outside the app). */
export function getRouteZone(value: string): RouteZone {
  const pathname = getPathname(value);

  if (isExternalUrl(pathname)) {
    return 'external';
  }

  const pathnameWithoutLocale = stripLocale(pathname);
  const match = ZONE_ROUTES.find((route) => matchesPrefix(pathnameWithoutLocale, route.prefix));

  return match ? match.zone : 'main';
}

/**
 * Builds the main zone's `rewrites()` rules from the route table.
 * Static assets come first so they are never shadowed by application pages.
 */
export function buildZoneRewrites(): ZoneRewrite[] {
  const rewrites: ZoneRewrite[] = [];

  for (const zone of ROUTED_ZONES) {
    const { assetPrefix } = ZONES[zone];
    const origin = resolveZoneOrigin(zone);

    rewrites.push({
      source: `${assetPrefix}/_next/:path*`,
      destination: `${origin}${assetPrefix}/_next/:path*`,
    });
  }

  for (const { prefix, zone } of ZONE_ROUTES) {
    const origin = resolveZoneOrigin(zone);

    rewrites.push({
      source: `/:locale${LOCALE_PATTERN}${prefix}`,
      destination: `${origin}/:locale${prefix}`,
    });
    rewrites.push({
      source: `/:locale${LOCALE_PATTERN}${prefix}/:path*`,
      destination: `${origin}/:locale${prefix}/:path*`,
    });
  }

  return rewrites;
}
