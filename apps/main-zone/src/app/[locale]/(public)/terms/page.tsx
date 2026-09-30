import { ZoneAwareLink as Link } from '@cheerfully/shared/components/navigation/ZoneAwareLink';
import { FileText, Mail, ShoppingBag } from 'lucide-react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import styles from './TermsPage.module.css';

const sectionKeys = [
  'agreement',
  'account',
  'productsAndOrders',
  'pricingAndPayment',
  'shipping',
  'cancellationAndReturns',
  'customerContent',
  'intellectualProperty',
  'changesAndContact',
] as const;

type TermsSection = {
  title: string;
  body1: string;
  body2: string;
  items: string[];
};

export default async function TermsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'terms' });

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <header className={styles.hero}>
          <div className={styles.heroIcon} aria-hidden="true">
            <FileText size={25} />
          </div>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>{t('eyebrow')}</p>
            <h1 className={styles.title}>{t('title')}</h1>
            <p className={styles.subtitle}>{t('subtitle')}</p>
          </div>
        </header>

        <div className={styles.layout}>
          <aside className={styles.sidebar} aria-label={t('contentsLabel')}>
            <nav className={styles.contentsCard}>
              <p className={styles.contentsEyebrow}>{t('contentsTitle')}</p>
              <ol className={styles.contentsList}>
                {sectionKeys.map((key, index) => {
                  const section = t.raw(`sections.${key}`) as TermsSection;

                  return (
                    <li key={key}>
                      <a href={`#${key}`}>
                        <span>{String(index + 1).padStart(2, '0')}</span>
                        {section.title}
                      </a>
                    </li>
                  );
                })}
              </ol>
            </nav>

            <div className={styles.helpCard}>
              <p className={styles.helpTitle}>{t('helpTitle')}</p>
              <p className={styles.helpText}>{t('helpText')}</p>
              <div className={styles.helpLinks}>
                <Link href={`/${locale}/contact`} className={styles.helpLink}>
                  <Mail size={17} aria-hidden="true" />
                  {t('contactCta')}
                </Link>
                <Link href={`/${locale}/shop`} className={styles.helpLink}>
                  <ShoppingBag size={17} aria-hidden="true" />
                  {t('shopCta')}
                </Link>
              </div>
            </div>
          </aside>

          <article className={styles.document}>
            <p className={styles.introduction}>{t('introduction')}</p>

            {sectionKeys.map((key, index) => {
              const section = t.raw(`sections.${key}`) as TermsSection;

              return (
                <section key={key} id={key} className={styles.section}>
                  <div className={styles.sectionNumber} aria-hidden="true">
                    {String(index + 1).padStart(2, '0')}
                  </div>
                  <div className={styles.sectionContent}>
                    <h2>{section.title}</h2>
                    <p>{section.body1}</p>
                    <p>{section.body2}</p>
                    {section.items.length > 0 && (
                      <ul>
                        {section.items.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </section>
              );
            })}

            <p className={styles.closingNote}>{t('closingNote')}</p>
          </article>
        </div>
      </div>
    </div>
  );
}
