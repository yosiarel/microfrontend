import { getLocale, getTranslations } from 'next-intl/server';
import { NotFoundView } from '@cheerfully/shared/components/ui/NotFoundView/NotFoundView';

export default async function LocaleNotFound() {
  const locale = await getLocale();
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
