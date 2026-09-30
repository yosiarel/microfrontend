/**
 * Cross-zone link resolution (client-facing).
 *
 * Depends on `zone-routes.ts` only for the shared notion of an external URL;
 * the route table itself stays out of this module so the client bundle never
 * has a reason to pull in the rewrites generator.
 */

import { isExternalUrl } from './zone-routes';

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '');
}

/**
 * Public origin every zone is served from (`NEXT_PUBLIC_APP_URL`).
 * Statically referenced so Next can inline the value into client bundles.
 */
export function getPublicAppOrigin(): string {
  const value = typeof process !== 'undefined' ? process.env.NEXT_PUBLIC_APP_URL : undefined;

  return value ? trimTrailingSlash(value) : '';
}

/**
 * Rewrites a cross-zone link onto the public origin, so navigation never
 * depends on the zone a user happens to be on redirecting back to the main
 * zone. External links are returned untouched.
 */
export function toPublicOriginHref(href: string): string {
  if (isExternalUrl(href)) {
    return href;
  }

  const origin = getPublicAppOrigin();
  if (!origin) {
    return href;
  }

  return `${origin}${href.startsWith('/') ? href : `/${href}`}`;
}
