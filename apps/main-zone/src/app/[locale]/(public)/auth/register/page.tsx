'use client';

import { navigateByZone } from '@cheerfully/shared/components/navigation/ZoneAwareLink';

import { useState } from 'react';
import { ZoneAwareLink as Link } from '@cheerfully/shared/components/navigation/ZoneAwareLink';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { signIn } from 'next-auth/react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { swal } from '@cheerfully/shared/lib/sweetalert';
import { authApi } from '@cheerfully/domains/auth';
import { useAuthStore } from '@cheerfully/shared/state/authStore';
import styles from './RegisterPage.module.css';

const registerSchema = z
  .object({
    name: z.string().min(2, 'Nama lengkap minimal 2 karakter'),
    email: z.string().email('Format email tidak valid'),
    phone: z.string().optional(),
    password: z.string().min(6, 'Password minimal 6 karakter'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Konfirmasi password tidak cocok',
    path: ['confirmPassword'],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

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

export default function RegisterPage() {
  const locale = useLocale();
  const router = useRouter();
  const t = useTranslations('auth.register');
  const setAuth = useAuthStore((state) => state.setAuth);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setIsSubmitting(true);
    try {
      const res = await authApi.register({
        name: values.name,
        email: values.email,
        phone: values.phone || undefined,
        password: values.password,
      });

      setAuth(res.user, res.accessToken);

      const nextAuthRes = await signIn('credentials', {
        redirect: false,
        email: values.email,
        password: values.password,
      });

      if (nextAuthRes?.error) {
        throw new Error('Autentikasi sesi gagal. Silakan masuk kembali.');
      }

      swal.success(
        locale === 'id' ? 'Pendaftaran Berhasil!' : 'Registration Successful!',
        locale === 'id' ? `Selamat datang di Cheerfully, ${res.user.name}!` : `Welcome to Cheerfully, ${res.user.name}!`
      );

      navigateByZone(router, `/${locale}`);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Terjadi kesalahan saat pendaftaran.';
      swal.error('Gagal Mendaftar', message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsGoogleLoading(true);
    try {
      await signIn('google', { callbackUrl: `/${locale}` });
    } catch {
      setIsGoogleLoading(false);
      swal.error(
        locale === 'id' ? 'Gagal Mendaftar' : 'Registration Failed',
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
              <label className={styles.label}>{t('nameLabel')}</label>
              <input
                type="text"
                className={styles.input}
                placeholder="Contoh: Budi Santoso"
                {...register('name')}
              />
              {errors.name && <span className={styles.errorText}>{errors.name.message}</span>}
            </div>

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
              <label className={styles.label}>Nomor Telepon / WA (Opsional)</label>
              <input
                type="text"
                className={styles.input}
                placeholder="081234567890"
                {...register('phone')}
              />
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

            <div className={styles.inputGroup}>
              <label className={styles.label}>{t('confirmPasswordLabel')}</label>
              <input
                type="password"
                className={styles.input}
                placeholder="••••••••"
                {...register('confirmPassword')}
              />
              {errors.confirmPassword && (
                <span className={styles.errorText}>{errors.confirmPassword.message}</span>
              )}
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
            <span>{t('hasAccount')} </span>
            <Link href={`/${locale}/auth/login`} className={styles.link}>
              {t('loginLink')}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
