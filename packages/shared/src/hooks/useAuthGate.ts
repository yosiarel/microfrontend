'use client';

import { navigateByZone } from '@/shared/components/navigation/ZoneAwareLink';

import { useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useLocale, useTranslations } from 'next-intl';
import { usePathname, useRouter } from 'next/navigation';
import { swal } from '@/shared/lib/sweetalert';
import { isAdminRole } from '@/shared/lib/rbac';

export function useAuthGate() {
  const { data: session, status } = useSession();
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations('shop');

  const runWhenAuthenticated = useCallback(
    async (action: (token: string) => Promise<void> | void) => {
      if (status === 'loading') return false;

      const token = session?.user?.accessToken;
      if (session?.user && token) {
        await action(token);
        return true;
      }

      const result = await swal.confirm(t('loginRequiredTitle'), t('loginRequiredMessage'));
      if (result.isConfirmed) {
        const callbackUrl = encodeURIComponent(pathname || `/${locale}/shop`);
        navigateByZone(router, `/${locale}/auth/login?callbackUrl=${callbackUrl}`);
      }
      return false;
    },
    [locale, pathname, router, session, status, t]
  );

  const runWhenCustomer = useCallback(
    async (action: (token: string) => Promise<void> | void) => {
      if (status === 'loading') return false;

      const token = session?.user?.accessToken;
      if (session?.user && token) {
        if (isAdminRole(session.user.role)) {
          await swal.error(t('adminCannotShopTitle'), t('adminCannotShopMessage'));
          return false;
        }

        await action(token);
        return true;
      }

      const result = await swal.confirm(t('loginRequiredTitle'), t('loginRequiredMessage'));
      if (result.isConfirmed) {
        const callbackUrl = encodeURIComponent(pathname || `/${locale}/shop`);
        navigateByZone(router, `/${locale}/auth/login?callbackUrl=${callbackUrl}`);
      }
      return false;
    },
    [locale, pathname, router, session, status, t]
  );

  return { runWhenAuthenticated, runWhenCustomer, isAuthenticated: Boolean(session?.user) };
}
