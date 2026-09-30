import { getTranslations, setRequestLocale } from 'next-intl/server';
import { NotFoundView } from '@cheerfully/shared/components/ui/NotFoundView/NotFoundView';

export default async function NotFoundPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'notFound' });

  return (
    <NotFoundView
      locale={locale}
      copy={{
        code: t('code'),
        title: t('title'),
        subtitle: t('subtitle'),
        backHome: t('backHome'),
      }}
    />
  );
}
