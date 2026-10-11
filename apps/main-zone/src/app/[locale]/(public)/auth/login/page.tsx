'use client';

import { navigateByZone } from '@cheerfully/shared/components/navigation/ZoneAwareLink';

import { Suspense, useState, useEffect } from 'react';
import { ZoneAwareLink as Link } from '@cheerfully/shared/components/navigation/ZoneAwareLink';
import { useRouter, useSearchParams } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { useLocale, useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { swal } from '@cheerfully/shared/lib/sweetalert';
import { authApi } from '@cheerfully/domains/auth';
import { useAuthStore } from '@cheerfully/shared/state/authStore';
import { isAdminRole } from '@cheerfully/shared/lib/rbac';
import styles from './LoginPage.module.css';

function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.98 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
      />
    </svg>
  );
}

const loginSchema = z.object({
  email: z.string().email('Format email tidak valid'),
  password: z.string().min(6, 'Password minimal 6 karakter'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const t = useTranslations('auth.login');
  const setAuth = useAuthStore((state) => state.setAuth);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  useEffect(() => {
    const errorParam = searchParams.get('error');
    if (errorParam) {
      swal.error(
        locale === 'id' ? 'Gagal Masuk' : 'Sign In Failed',
        locale === 'id'
          ? 'Gagal masuk dengan Google. Silakan coba lagi.'
          : 'Failed to sign in with Google. Please try again.'
      );
    }
  }, [searchParams, locale]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setIsSubmitting(true);
    try {
      const res = await authApi.login(values);
      
      // Authenticate with NextAuth to set the session cookie for middleware
      const nextAuthRes = await signIn('credentials', {
        redirect: false,
        email: values.email,
        password: values.password,
      });

      if (nextAuthRes?.error) {
        throw new Error('Autentikasi sesi gagal.');
      }

      setAuth(res.user, res.accessToken);

      swal.toast(
        locale === 'id' ? `Selamat datang kembali, ${res.user.name}!` : `Welcome back, ${res.user.name}!`,
        'success'
      );

      const callbackUrl = searchParams.get('callbackUrl');
      if (callbackUrl?.startsWith('/')) {
        navigateByZone(router, callbackUrl);
      } else if (isAdminRole(res.user.role)) {
        navigateByZone(router, `/${locale}/admin`);
      } else {
        navigateByZone(router, `/${locale}`);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Email atau password salah.';
      swal.error('Gagal Masuk', message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsGoogleLoading(true);
    try {
      const callbackUrl = searchParams.get('callbackUrl') || `/${locale}`;
      await signIn('google', { callbackUrl });
    } catch {
      setIsGoogleLoading(false);
      swal.error(
        locale === 'id' ? 'Gagal Masuk' : 'Sign In Failed',
        locale === 'id'
          ? 'Terjadi kesalahan saat menghubungkan ke Google.'
          : 'An error occurred while connecting to Google.'
      );
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <div className={styles.card}>
          <div className={styles.header}>
            <h1 className={styles.title}>{t('title')}</h1>
            <p className={styles.subtitle}>{t('subtitle')}</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className={styles.form}>
            <div className={styles.inputGroup}>
              <label className={styles.label}>{t('emailLabel')}</label>
              <input
                type="email"
                className={styles.input}
                placeholder="nama@email.com"
                {...register('email')}
              />
              {errors.email && <span className={styles.errorText}>{errors.email.message}</span>}
            </div>

            <div className={styles.inputGroup}>
              <label className={styles.label}>{t('passwordLabel')}</label>
              <input
                type="password"
                className={styles.input}
                placeholder="••••••••"
                {...register('password')}
              />
              {errors.password && <span className={styles.errorText}>{errors.password.message}</span>}
            </div>

            <button type="submit" className={styles.submitBtn} disabled={isSubmitting || isGoogleLoading}>
              <span>{isSubmitting ? 'Memproses...' : t('title')}</span>
            </button>
          </form>

          <div className={styles.divider}>
            <span className={styles.dividerSpan}>{t('divider')}</span>
          </div>

          <button
            type="button"
            className={styles.googleBtn}
            onClick={handleGoogleSignIn}
            disabled={isSubmitting || isGoogleLoading}
          >
            <GoogleIcon />
            <span>
              {isGoogleLoading
                ? locale === 'id'
                  ? 'Menghubungkan...'
                  : 'Connecting...'
                : t('googleButton')}
            </span>
          </button>

          <div className={styles.footer}>
            <span>{t('noAccount')} </span>
            <Link href={`/${locale}/auth/register`} className={styles.link}>
              {t('registerLink')}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
