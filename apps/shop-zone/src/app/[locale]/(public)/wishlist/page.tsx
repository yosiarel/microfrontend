'use client';

import { ZoneAwareLink as Link } from '@cheerfully/shared/components/navigation/ZoneAwareLink';
import { useLocale, useTranslations } from 'next-intl';
import { useSession } from 'next-auth/react';
import { ProductCard } from '@cheerfully/domains/shop';
import { useWishlistStore } from '@cheerfully/shared/state/wishlistStore';
import styles from './WishlistPage.module.css';

export default function WishlistPage() {
  const locale = useLocale();
  const t = useTranslations('shop');
  const { data: session, status } = useSession();
  const wishlistItems = useWishlistStore((state) => state.items);
  const products = wishlistItems.map((item) => item.product);

  if (status !== 'authenticated' || !session) {
    return (
      <div className={styles.page}>
        <div className={styles.emptyState}>
          <h1>{t('wishlistTitle')}</h1>
          <p>{t('loginRequiredMessage')}</p>
          <Link href={`/${locale}/auth/login?callbackUrl=/${locale}/wishlist`} className={styles.cta}>
            {t('loginRequiredTitle')}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <div className={styles.header}>
          <div>
            <p className={styles.eyebrow}>Cheerfully</p>
            <h1>{t('wishlistTitle')}</h1>
          </div>
          <span className={styles.count}>{products.length}</span>
        </div>

        {products.length === 0 ? (
          <div className={styles.emptyState}>
            <h2>{t('wishlistEmpty')}</h2>
            <p>{t('wishlistEmptyDesc')}</p>
            <Link href={`/${locale}/shop`} className={styles.cta}>{t('allProducts')}</Link>
          </div>
        ) : (
          <div className={styles.grid}>
            {products.map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
        )}
      </div>
    </div>
  );
}
