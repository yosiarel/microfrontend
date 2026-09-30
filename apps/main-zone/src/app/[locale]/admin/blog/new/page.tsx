'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useAuthStore } from '@/domains/auth';
import { BlogEditorPage } from '../BlogEditorPage';
import styles from './NewBlogPage.module.css';

export default function NewBlogPage() {
  const locale = useLocale();
  const router = useRouter();
  const t = useTranslations('admin.blog');
  const token = useAuthStore((state) => state.token);
  const blogPath = `/${locale}/admin/blog`;

  return (
    <main className={styles.page}>
      <Link href={blogPath} className={styles.backLink}>
        <ArrowLeft size={17} aria-hidden="true" />
        <span>{t('backToArticles')}</span>
      </Link>

      <BlogEditorPage
        token={token || undefined}
        onSaved={() => router.push(blogPath)}
        onCancel={() => router.push(blogPath)}
      />
    </main>
  );
}
