/**
 * Domain layer for every zone.
 *
 * Applications import a specific domain by subpath, e.g.
 * `@cheerfully/domains/shop` or `@cheerfully/domains/content`, so only the code
 * they actually use is bundled. The root barrel exists for convenience.
 */

export * as auth from './auth';
export * as user from './user';
export * as shop from './shop';
export * as content from './content';
export * as admin from './admin';
export * as operations from './operations';
export * as support from './support';
