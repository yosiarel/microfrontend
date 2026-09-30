'use client';

import { useEffect, useState } from 'react';
import { ZoneAwareLink as Link } from '@cheerfully/shared/components/navigation/ZoneAwareLink';
import { useCallback } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Plus, Trash2, Eye } from 'lucide-react';
import { formatDate } from '@cheerfully/shared/lib/formatters';
import { swal } from '@cheerfully/shared/lib/sweetalert';
import { BlogPost, contentApi } from '@cheerfully/domains/content';
import { useAuthStore } from '@cheerfully/shared/state/authStore';
import styles from './AdminBlogPage.module.css';

export default function AdminBlogPage() {
  const locale = useLocale();
  const t = useTranslations('admin.blog');
  const token = useAuthStore((state) => state.token);
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchPosts = useCallback(() => {
    setIsLoading(true);
    return contentApi
      .getAllBlogPosts({ limit: 50 }, token || undefined)
      .then((res) => setPosts(res.data))
      .catch(() => setPosts([]))
      .finally(() => setIsLoading(false));
  }, [token]);

  useEffect(() => {
    void fetchPosts();
  }, [fetchPosts]);

  const handleDelete = (id: string, title: string) => {
    swal.delete(title).then((res) => {
      if (res.isConfirmed) {
        contentApi
          .deleteBlogPost(id, token || undefined)
          .then(() => {
            swal.toast(t('deleteSuccess'), 'success');
            void fetchPosts();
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

        <Link href={`/${locale}/admin/blog/new`} className={styles.addBtn}>
          <Plus size={18} />
          <span>{t('createArticle')}</span>
        </Link>
      </div>

      <div className={styles.card}>
        {isLoading ? (
          <p>{t('loading')}</p>
        ) : posts.length === 0 ? (
          <p>{t('empty')}</p>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>{t('articleColumn')}</th>
                <th>{t('categoryColumn')}</th>
                <th>{t('authorColumn')}</th>
                <th>{t('statusColumn')}</th>
                <th>{t('dateColumn')}</th>
                <th>{t('actionsColumn')}</th>
              </tr>
            </thead>
            <tbody>
              {posts.map((post) => {
                const title = locale === 'id' ? post.titleId : post.titleEn;
                return (
                  <tr key={post.id}>
                    <td>
                      <strong style={{ fontSize: '0.95rem' }}>{title}</strong>
                    </td>
                    <td>{post.category}</td>
                    <td>{post.author}</td>
                    <td>
                      <span
                        style={{
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: 'var(--radius-full)',
                          background: post.isPublished ? '#E8F5E9' : '#FFF9C4',
                          color: post.isPublished ? '#2E7D32' : '#F57F17',
                        }}
                      >
                        {post.isPublished ? t('published') : t('draft')}
                      </span>
                    </td>
                    <td>{formatDate(post.publishedAt || post.createdAt, locale)}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <Link href={`/${locale}/blog/${post.slug}`} style={{ color: 'var(--color-text-secondary)' }} title={t('viewArticle')}>
                          <Eye size={16} />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(post.id, title)}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-destructive)' }}
                          title={t('deleteArticle')}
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
