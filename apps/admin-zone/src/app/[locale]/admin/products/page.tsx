'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { ZoneAwareLink as Link } from '@cheerfully/shared/components/navigation/ZoneAwareLink';
import { useLocale } from 'next-intl';
import { Plus, Trash2, Eye } from 'lucide-react';
import { formatCurrency } from '@cheerfully/shared/lib/formatters';
import { swal } from '@cheerfully/shared/lib/sweetalert';
import { shopApi, Product } from '@cheerfully/domains/shop';
import { operationsApi } from '@cheerfully/domains/operations';
import { useAuthStore } from '@cheerfully/shared/state/authStore';
import { useTranslations } from 'next-intl';
import styles from './AdminProductsPage.module.css';

export default function AdminProductsPage() {
  const locale = useLocale();
  const t = useTranslations('admin.products');
  const token = useAuthStore((state) => state.token);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchProducts = () => {
    setIsLoading(true);
    shopApi
      .getProducts({ limit: 50 })
      .then((res) => setProducts(res.data))
      .catch(() => setProducts([]))
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleDelete = (id: string, name: string) => {
    swal.delete(name).then((res) => {
      if (res.isConfirmed) {
        operationsApi
          .deleteProduct(id, token || undefined)
          .then(() => {
            swal.toast(t('deleteSuccess'), 'success');
            fetchProducts();
          })
          .catch((err) => {
            swal.error(t('deleteErrorTitle'), err.message || t('genericError'));
          });
      }
    });
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>{t('pageTitle')}</h1>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
            {t('pageDescription')}
          </p>
        </div>

        <Link href={`/${locale}/admin/products/new`} className={styles.addBtn}>
          <Plus size={18} />
          <span>{t('createProduct')}</span>
        </Link>
      </div>

      <div className={styles.card}>
        {isLoading ? (
          <p>{t('loading')}</p>
        ) : products.length === 0 ? (
          <p>{t('empty')}</p>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>{t('productColumn')}</th>
                <th>{t('categoryColumn')}</th>
                <th>{t('priceColumn')}</th>
                <th>{t('stockColumn')}</th>
                <th>{t('statusColumn')}</th>
                <th>{t('actionsColumn')}</th>
              </tr>
            </thead>
            <tbody>
              {products.map((prod) => {
                const name = locale === 'id' ? prod.nameId : prod.nameEn;
                const catName = locale === 'id' ? prod.category.nameId : prod.category.nameEn;
                return (
                  <tr key={prod.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div
                          style={{
                            width: '40px',
                            height: '40px',
                            borderRadius: 'var(--radius-sm)',
                            background: 'var(--color-background)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            overflow: 'hidden',
                          }}
                        >
                          {prod.images && prod.images.length > 0 ? (
                            <Image
                              src={prod.images[0]}
                              alt={name}
                              width={40}
                              height={40}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                          ) : (
                            <span>✨</span>
                          )}
                        </div>
                        <div>
                          <strong style={{ fontSize: '0.95rem' }}>{name}</strong>
                          {prod.sku && <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>SKU: {prod.sku}</div>}
                        </div>
                      </div>
                    </td>
                    <td>{catName}</td>
                    <td>
                      <strong style={{ color: 'var(--color-primary-dark)' }}>{formatCurrency(prod.price)}</strong>
                    </td>
                    <td>
                      <span style={{ color: prod.stock <= 5 ? 'var(--color-destructive)' : 'inherit', fontWeight: prod.stock <= 5 ? 700 : 400 }}>
                        {prod.stock}
                      </span>
                    </td>
                    <td>
                      <span
                        style={{
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: 'var(--radius-full)',
                          background: prod.isActive ? '#E8F5E9' : '#FFEBEE',
                          color: prod.isActive ? '#2E7D32' : '#C62828',
                        }}
                      >
                        {prod.isActive ? 'Aktif' : 'Non-aktif'}
                      </span>
                    </td>
                    <td>
                      <div className={styles.actionGroup}>
                        <Link href={`/${locale}/shop/${prod.slug}`} className={styles.actionBtn} title={t('viewProduct')} aria-label={t('viewProduct')}>
                          <Eye size={16} />
                        </Link>
                        <button
                          type="button"
                          className={`${styles.actionBtn} ${styles.deleteBtn}`}
                          onClick={() => handleDelete(prod.id, name)}
                          title={t('deleteProduct')}
                          aria-label={t('deleteProduct')}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
