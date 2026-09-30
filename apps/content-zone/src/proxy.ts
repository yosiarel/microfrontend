import createMiddleware from 'next-intl/middleware';
import { NextRequest, NextResponse } from 'next/server';
import { auth } from './auth';
import { locales, defaultLocale } from './i18n/config';
import { hasPermission, isAdminRole, type Permission } from '@cheerfully/shared/lib/rbac';

const intlMiddleware = createMiddleware({ locales, defaultLocale, localePrefix: 'always' });
const MAIN_ZONE_URL = process.env.MAIN_ZONE_URL ?? 'http://localhost:3000';
const ownedRoutes = ['/blog', '/faq', '/contact', '/testimonials'];
const protectedRoutes = ['/profile', '/checkout'];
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
const authRoutes = ['/auth/login', '/auth/register'];

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const pathnameWithoutLocale = pathname.replace(/^\/(id|en)/, '') || '/';
  const ownsRoute = ownedRoutes.some((route) => pathnameWithoutLocale === route || pathnameWithoutLocale.startsWith(`${route}/`));

  if (!ownsRoute) {
    return NextResponse.redirect(new URL(`${pathname}${request.nextUrl.search}`, MAIN_ZONE_URL));
  }

  const isProtectedRoute = protectedRoutes.some((route) => pathnameWithoutLocale.startsWith(route));
  const isAdminRoute = adminRoutes.some((route) => pathnameWithoutLocale.startsWith(route));
  const isAuthRoute = authRoutes.some((route) => pathnameWithoutLocale.startsWith(route));

  if (isProtectedRoute || isAdminRoute || isAuthRoute) {
    const session = await auth();
    if (isProtectedRoute && !session) {
      const locale = pathname.match(/^\/(id|en)/)?.[1] || defaultLocale;
      const loginUrl = new URL(`/${locale}/auth/login`, request.url);
      loginUrl.searchParams.set('callbackUrl', pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (isAdminRoute) {
      if (!session) {
        const locale = pathname.match(/^\/(id|en)/)?.[1] || defaultLocale;
        const loginUrl = new URL(`/${locale}/auth/login`, request.url);
        loginUrl.searchParams.set('callbackUrl', pathname);
        return NextResponse.redirect(loginUrl);
      }
      const role = session.user?.role;
      const requiredPermission = adminRoutePermissions.find(({ route }) => pathnameWithoutLocale.startsWith(route))?.permission;
      if (!isAdminRole(role) || (requiredPermission && !hasPermission(role, requiredPermission))) {
        const locale = pathname.match(/^\/(id|en)/)?.[1] || defaultLocale;
        return NextResponse.redirect(new URL(`/${locale}`, request.url));
      }
    }
    if (isAuthRoute && session) {
      const locale = pathname.match(/^\/(id|en)/)?.[1] || defaultLocale;
      return NextResponse.redirect(new URL(`/${locale}`, request.url));
    }
  }

  return intlMiddleware(request);
}

export const config = { matcher: ['/((?!api|_next|.*\\..*).*)'] };
