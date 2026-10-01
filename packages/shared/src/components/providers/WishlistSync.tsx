'use client';

import { useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { wishlistApi } from '@/shared/state/wishlistApi';
import { useWishlistStore } from '@/shared/state/wishlistStore';

/**
 * Keeps the client wishlist store in sync with the server for signed-in users.
 * Mounted by every zone's public layout, so it lives in the shared layer
 * instead of a single zone's domain.
 */
export function WishlistSync() {
  const { data: session, status } = useSession();
  const setItems = useWishlistStore((state) => state.setItems);
  const clear = useWishlistStore((state) => state.clear);

  useEffect(() => {
    if (status === 'unauthenticated') {
      clear();
      return;
    }

    const token = session?.user?.accessToken;
    if (status !== 'authenticated' || !token) return;

    let cancelled = false;
    wishlistApi.getAll(token).then((items) => {
      if (!cancelled) setItems(items);
    }).catch(() => {
      if (!cancelled) clear();
    });

    return () => { cancelled = true; };
  }, [clear, session?.user?.accessToken, setItems, status]);

  return null;
}
