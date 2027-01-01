// Client-side cross-zone href helpers. Kept separate from zone-routes.ts
// so client bundles do not pull in the server rewrites generator.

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

// Resolves cross-zone paths against the public origin; leaves external URLs untouched.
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
