'use client';

import { SessionProvider, useSession } from 'next-auth/react';
import { useEffect } from 'react';
import { useAuthStore } from '@/shared/state/authStore';
import type { User } from '@/shared/types/user';
import type { UserRole } from '@/shared/lib/rbac';

function AuthSync() {
  const { data: session, status } = useSession();
  const setAuth = useAuthStore((state) => state.setAuth);
  const logout = useAuthStore((state) => state.logout);
  const currentToken = useAuthStore((state) => state.token);

  useEffect(() => {
    if (status === 'authenticated' && session?.user?.accessToken) {
      if (currentToken !== session.user.accessToken) {
        const user: User = {
          id: session.user.id,
          email: session.user.email || '',
          name: session.user.name || '',
          avatar: session.user.image,
          role: (session.user.role === 'ADMIN' ? 'SUPER_ADMIN' : session.user.role) as UserRole,
          provider: 'GOOGLE',
        };
        setAuth(user, session.user.accessToken);
      }
    } else if (status === 'unauthenticated' && currentToken) {
      logout();
    }
  }, [session, status, currentToken, setAuth, logout]);

  return null;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <AuthSync />
      {children}
    </SessionProvider>
  );
}
