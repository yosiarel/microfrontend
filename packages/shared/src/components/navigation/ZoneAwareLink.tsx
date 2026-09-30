'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { getRouteZone } from '@/shared/lib/zone-routes';
import { toPublicOriginHref } from '@/shared/lib/zone-links';

export { getRouteZone } from '@/shared/lib/zone-routes';

type RouterLike = { push: (href: string) => void };

interface ZoneAwareLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  href: string;
  children: ReactNode;
  prefetch?: boolean | null;
}

export function ZoneAwareLink({
  href,
  children,
  prefetch,
  ...anchorProps
}: ZoneAwareLinkProps) {
  const pathname = usePathname() || '/';
  const currentZone = getRouteZone(pathname);
  const targetZone = getRouteZone(href);

  if (currentZone === targetZone && targetZone !== 'external') {
    return (
      <Link href={href} prefetch={prefetch} {...anchorProps}>
        {children}
      </Link>
    );
  }

  // Cross-zone navigation is always a full document load, so it is resolved
  // against the public origin instead of the zone the user currently sits on.
  return (
    <a href={toPublicOriginHref(href)} {...anchorProps}>
      {children}
    </a>
  );
}

export function navigateByZone(router: RouterLike, href: string) {
  const currentPath = typeof window === 'undefined' ? '/' : window.location.pathname;
  const currentZone = getRouteZone(currentPath);
  const targetZone = getRouteZone(href);

  if (currentZone === targetZone && targetZone !== 'external') {
    router.push(href);
    return;
  }

  window.location.assign(toPublicOriginHref(href));
}
