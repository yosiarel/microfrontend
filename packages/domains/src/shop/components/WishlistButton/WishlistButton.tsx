'use client';

import { Heart } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Product } from '../../types';
import { wishlistApi } from '@cheerfully/shared/state/wishlistApi';
import { useWishlistStore } from '@cheerfully/shared/state/wishlistStore';
import { useAuthGate } from '@cheerfully/shared/hooks/useAuthGate';
import { swal } from '@cheerfully/shared/lib/sweetalert';
import styles from './WishlistButton.module.css';

interface WishlistButtonProps {
  product: Product;
  compact?: boolean;
}

export function WishlistButton({ product, compact = false }: WishlistButtonProps) {
  const t = useTranslations('shop');
  const { runWhenAuthenticated } = useAuthGate();
  const isWishlisted = useWishlistStore((state) => state.hasProduct(product.id));
  const addItem = useWishlistStore((state) => state.addItem);
  const removeItem = useWishlistStore((state) => state.removeItem);

  const handleClick = async (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();

    try {
      await runWhenAuthenticated(async (token) => {
        if (isWishlisted) {
          await wishlistApi.remove(token, product.id);
          removeItem(product.id);
          swal.toast(t('wishlistRemoved'), 'success');
          return;
        }

        const item = await wishlistApi.add(token, product.id);
        addItem(item);
        swal.toast(t('wishlistAdded'), 'success');
      });
    } catch {
      swal.error(t('wishlistError'));
    }
  };

  return (
    <button
      type="button"
      className={`${styles.button} ${compact ? styles.compact : ''} ${isWishlisted ? styles.active : ''}`}
      onClick={handleClick}
      aria-label={isWishlisted ? t('removeFromWishlist') : t('addToWishlist')}
      aria-pressed={isWishlisted}
      title={isWishlisted ? t('removeFromWishlist') : t('addToWishlist')}
    >
      <Heart size={compact ? 18 : 20} fill={isWishlisted ? 'currentColor' : 'none'} />
    </button>
  );
}
