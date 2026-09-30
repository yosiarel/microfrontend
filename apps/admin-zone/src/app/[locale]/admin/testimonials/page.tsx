'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { Search, Star, Trash2, UserRound, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { AdminTestimonial, contentApi } from '@cheerfully/domains/content';
import { useAuthStore } from '@cheerfully/shared/state/authStore';
import { formatDate } from '@cheerfully/shared/lib/formatters';
import { swal } from '@cheerfully/shared/lib/sweetalert';
import styles from './AdminTestimonialsPage.module.css';

type StatusFilter = 'all' | 'visible' | 'withdrawn';

export default function AdminTestimonialsPage() {
  const t = useTranslations('admin.testimonials');
  const token = useAuthStore((state) => state.token);
  const [testimonials, setTestimonials] = useState<AdminTestimonial[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [savingId, setSavingId] = useState('');

  const fetchTestimonials = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');

    try {
      const response = await contentApi.getAllTestimonials(token || undefined);
      const items = response.data || [];
      setTestimonials(items);
    } catch (error) {
      setTestimonials([]);
      setErrorMessage(error instanceof Error ? error.message : t('genericError'));
    } finally {
      setIsLoading(false);
    }
  }, [t, token]);

  useEffect(() => {
    void fetchTestimonials();
  }, [fetchTestimonials]);

  const filteredTestimonials = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return testimonials.filter((testimonial) => {
      const matchesStatus = statusFilter === 'all' || (statusFilter === 'visible' ? testimonial.isApproved : !testimonial.isApproved);
      const matchesSearch = !normalizedSearch || testimonial.name.toLowerCase().includes(normalizedSearch) || testimonial.content.toLowerCase().includes(normalizedSearch);
      return matchesStatus && matchesSearch;
    });
  }, [search, statusFilter, testimonials]);

  const withdrawTestimonial = async (testimonial: AdminTestimonial) => {
    if (!testimonial.isApproved) return;

    const confirmation = await swal.confirm(
      t('withdrawConfirmTitle'),
      t('withdrawConfirmMessage', { name: testimonial.name })
    );

    if (!confirmation.isConfirmed) return;

    setSavingId(testimonial.id);
    try {
      await contentApi.updateTestimonial(testimonial.id, { isApproved: false }, token || undefined);
      swal.toast(t('withdrawnSuccess'), 'success');
      await fetchTestimonials();
    } catch (error) {
      swal.error(t('updateErrorTitle'), error instanceof Error ? error.message : t('genericError'));
    } finally {
      setSavingId('');
    }
  };

  const deleteTestimonial = async (testimonial: AdminTestimonial) => {
    const confirmation = await swal.delete(testimonial.name);
    if (!confirmation.isConfirmed) return;

    setSavingId(testimonial.id);
    try {
      await contentApi.deleteTestimonial(testimonial.id, token || undefined);
      swal.toast(t('deleteSuccess'), 'success');
      await fetchTestimonials();
    } catch (error) {
      swal.error(t('deleteErrorTitle'), error instanceof Error ? error.message : t('genericError'));
    } finally {
      setSavingId('');
    }
  };

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>{t('eyebrow')}</p>
          <h1 className={styles.title}>{t('pageTitle')}</h1>
          <p className={styles.description}>{t('pageDescription')}</p>
        </div>
        <div className={styles.summary} aria-live="polite">
          <span><strong>{testimonials.filter((item) => item.isApproved).length}</strong> {t('visibleCount')}</span>
          <span><strong>{testimonials.filter((item) => !item.isApproved).length}</strong> {t('withdrawnCount')}</span>
        </div>
      </header>

      <section className={styles.toolbar} aria-label={t('filterLabel')}>
        <label className={styles.searchField}>
          <span className={styles.visuallyHidden}>{t('searchLabel')}</span>
          <Search size={18} aria-hidden="true" />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('searchPlaceholder')} />
        </label>
        <div className={styles.filterTabs} role="group" aria-label={t('statusFilterLabel')}>
          {(['all', 'visible', 'withdrawn'] as StatusFilter[]).map((filter) => (
            <button key={filter} type="button" className={statusFilter === filter ? styles.filterActive : ''} onClick={() => setStatusFilter(filter)}>
              {filter === 'all' ? t('allFilter') : filter === 'visible' ? t('visibleFilter') : t('withdrawnFilter')}
            </button>
          ))}
        </div>
      </section>

      {errorMessage && <p className={styles.errorState} role="alert">{errorMessage}</p>}

      {isLoading ? (
        <section className={styles.stateCard} role="status">{t('loading')}</section>
      ) : filteredTestimonials.length === 0 ? (
        <section className={styles.stateCard}>
          <UserRound size={32} aria-hidden="true" />
          <strong>{t('emptyTitle')}</strong>
          <p>{t('emptyDescription')}</p>
        </section>
      ) : (
        <section className={styles.grid} aria-label={t('listLabel')}>
          {filteredTestimonials.map((testimonial) => {
            const isSaving = savingId === testimonial.id;

            return (
              <article key={testimonial.id} className={styles.testimonialCard}>
                <header className={styles.cardHeader}>
                  <div className={styles.authorInfo}>
                    {testimonial.avatar ? <Image src={testimonial.avatar} alt="" className={styles.avatar} width={48} height={48} /> : <span className={styles.avatarFallback}>{testimonial.name.slice(0, 1).toUpperCase()}</span>}
                    <div>
                      <strong>{testimonial.name}</strong>
                      <span>{formatDate(testimonial.createdAt)}</span>
                    </div>
                  </div>
                  <span className={`${styles.statusBadge} ${testimonial.isApproved ? styles.visible : styles.withdrawn}`}>
                    {testimonial.isApproved ? t('visibleStatus') : t('withdrawnStatus')}
                  </span>
                </header>

                <div className={styles.ratingRow} aria-label={t('ratingLabel', { rating: testimonial.rating })}>
                  {Array.from({ length: 5 }, (_, index) => <Star key={index} size={17} fill={index < testimonial.rating ? 'currentColor' : 'none'} aria-hidden="true" />)}
                </div>

                <p className={styles.contentText}>{testimonial.content}</p>

                <footer className={styles.cardActions}>
                  {testimonial.isApproved && <button type="button" className={`${styles.approvalButton} ${styles.rejectButton}`} onClick={() => void withdrawTestimonial(testimonial)} disabled={isSaving}>
                    <X size={16} aria-hidden="true" />
                    <span>{t('withdrawApproval')}</span>
                  </button>}
                  <button type="button" className={styles.deleteButton} onClick={() => void deleteTestimonial(testimonial)} disabled={isSaving} aria-label={`${t('delete')} ${testimonial.name}`}>
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </footer>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
