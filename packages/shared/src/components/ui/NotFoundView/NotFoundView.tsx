import { ZoneAwareLink as Link } from '@/shared/components/navigation/ZoneAwareLink';
import { LottieAnimation } from '@/shared/components/ui/LottieAnimation/LottieAnimation';
import styles from './NotFoundView.module.css';

export interface NotFoundViewCopy {
  code: string;
  title: string;
  subtitle: string;
  backHome: string;
}

export function NotFoundView({ locale, copy }: { locale: string; copy: NotFoundViewCopy }) {
  return (
    <div className={styles.wrapper}>
      <div className={styles.card}>
        <div className={styles.lottieContainer} aria-hidden="true">
          <LottieAnimation type="NOT_FOUND" width="100%" height="100%" />
        </div>

        <p className={styles.code}>{copy.code}</p>
        <h1 className={styles.title}>{copy.title}</h1>
        <p className={styles.subtitle}>{copy.subtitle}</p>

        <Link href={`/${locale}`} className={styles.backButton}>
          {copy.backHome}
        </Link>
      </div>
    </div>
  );
}
