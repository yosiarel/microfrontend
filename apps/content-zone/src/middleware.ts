import createMiddleware from 'next-intl/middleware';
import { NextRequest, NextResponse } from 'next/server';
import { auth } from './auth';
import { locales, defaultLocale } from './i18n/config';
import { hasPermission, isAdminRole, type Permission } from '@cheerfully/shared/lib/rbac';

const intlMiddleware = createMiddleware({
  locales,
  defaultLocale,
  localePrefix: 'always',
});

const MAIN_ZONE_URL = process.env.MAIN_ZONE_URL ?? 'http://localhost:3000';
const ownedRoutes = ['/blog', '/faq', '/contact', '/testimonials'];

// Routes that require authentication
const protectedRoutes = ['/profile', '/checkout'];

// Routes that require an admin permission
const adminRoutes = ['/admin'];

const adminRoutePermissions: Array<{ route: string; permission: Permission }> = [
  { route: '/admin/products', permission: 'products.manage' },
  { route: '/admin/orders', permission: 'orders.manage' },
  { route: '/admin/blog', permission: 'blog.manage' },
  { route: '/admin/testimonials', permission: 'testimonials.manage' },
  { route: '/admin/faq', permission: 'faq.manage' },
  { route: '/admin/messages', permission: 'messages.manage' },
  { route: '/admin/users', permission: 'users.manage' },
  { route: '/admin/settings', permission: 'settings.manage' },
  { route: '/admin/upload', permission: 'uploads.manage' },
];

// Routes that should redirect to home if already authenticated
const authRoutes = ['/auth/login', '/auth/register'];

export default async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Strip locale prefix for route matching
  const pathnameWithoutLocale = pathname.replace(/^\/(id|en)/, '') || '/';

  const ownsRoute = ownedRoutes.some((route) =>
    pathnameWithoutLocale === route || pathnameWithoutLocale.startsWith(`${route}/`)
  );
  if (!ownsRoute) {
    return NextResponse.redirect(new URL(`${pathname}${request.nextUrl.search}`, MAIN_ZONE_URL));
  }

  // Check if this is a protected or admin route
  const isProtectedRoute = protectedRoutes.some((route) =>
    pathnameWithoutLocale.startsWith(route)
  );
  const isAdminRoute = adminRoutes.some((route) =>
    pathnameWithoutLocale.startsWith(route)
  );
  const isAuthRoute = authRoutes.some((route) =>
    pathnameWithoutLocale.startsWith(route)
  );

  // For protected/admin routes, check auth via NextAuth
  if (isProtectedRoute || isAdminRoute || isAuthRoute) {
    const session = await auth();

    // Protected routes: redirect to login if not authenticated
    if (isProtectedRoute && !session) {
      const locale = pathname.match(/^\/(id|en)/)?.[1] || defaultLocale;
      const loginUrl = new URL(`/${locale}/auth/login`, request.url);
      loginUrl.searchParams.set('callbackUrl', pathname);
      return NextResponse.redirect(loginUrl);
    }

    // Admin routes: redirect to home if not admin
    if (isAdminRoute) {
      if (!session) {
        const locale = pathname.match(/^\/(id|en)/)?.[1] || defaultLocale;
        const loginUrl = new URL(`/${locale}/auth/login`, request.url);
        loginUrl.searchParams.set('callbackUrl', pathname);
        return NextResponse.redirect(loginUrl);
      }
      const role = session.user?.role;
      const requiredPermission = adminRoutePermissions.find(({ route }) =>
        pathnameWithoutLocale.startsWith(route)
      )?.permission;

      if (!isAdminRole(role) || (requiredPermission && !hasPermission(role, requiredPermission))) {
        const locale = pathname.match(/^\/(id|en)/)?.[1] || defaultLocale;
        return NextResponse.redirect(new URL(`/${locale}`, request.url));
      }
    }

    // Auth routes: redirect to home if already logged in
    if (isAuthRoute && session) {
      const locale = pathname.match(/^\/(id|en)/)?.[1] || defaultLocale;
      return NextResponse.redirect(new URL(`/${locale}`, request.url));
    }
  }

  // Apply i18n middleware for locale routing
  return intlMiddleware(request);
}

export const config = {
  matcher: ['/((?!api|_next|.*\\..*).*)'],
};
