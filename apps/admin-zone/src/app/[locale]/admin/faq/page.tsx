'use client';

import { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Check, Edit3, HelpCircle, Plus, Trash2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { AdminFAQ, contentApi } from '@cheerfully/domains/content';
import { useAuthStore } from '@cheerfully/shared/state/authStore';
import { swal } from '@cheerfully/shared/lib/sweetalert';
import styles from './AdminFAQPage.module.css';

const faqFormSchema = z.object({
  questionId: z.string().trim().min(1, 'Pertanyaan Bahasa Indonesia wajib diisi'),
  questionEn: z.string().trim().min(1, 'Pertanyaan English wajib diisi'),
  answerId: z.string().trim().min(1, 'Jawaban Bahasa Indonesia wajib diisi'),
  answerEn: z.string().trim().min(1, 'Jawaban English wajib diisi'),
  isActive: z.boolean(),
});

type FAQFormValues = z.infer<typeof faqFormSchema>;

const emptyValues: FAQFormValues = {
  questionId: '',
  questionEn: '',
  answerId: '',
  answerEn: '',
  isActive: true,
};

export default function AdminFAQPage() {
  const t = useTranslations('admin.faq');
  const token = useAuthStore((state) => state.token);
  const [faqs, setFaqs] = useState<AdminFAQ[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingFAQ, setEditingFAQ] = useState<AdminFAQ | null>(null);
  const [busyId, setBusyId] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FAQFormValues>({
    resolver: zodResolver(faqFormSchema),
    defaultValues: emptyValues,
  });

  const fetchFAQs = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');

    try {
      const response = await contentApi.getAllFAQs(token || undefined);
      setFaqs(response.data || []);
    } catch (error) {
      setFaqs([]);
      setErrorMessage(error instanceof Error ? error.message : t('genericError'));
    } finally {
      setIsLoading(false);
    }
  }, [t, token]);

  useEffect(() => {
    void fetchFAQs();
  }, [fetchFAQs]);

  const openCreateForm = () => {
    setEditingFAQ(null);
    reset(emptyValues);
    setIsFormOpen(true);
  };

  const openEditForm = (faq: AdminFAQ) => {
    setEditingFAQ(faq);
    reset({
      questionId: faq.questionId,
      questionEn: faq.questionEn,
      answerId: faq.answerId,
      answerEn: faq.answerEn,
      isActive: faq.isActive,
    });
    setIsFormOpen(true);
  };

  const closeForm = () => {
    if (isSubmitting) return;
    setIsFormOpen(false);
    setEditingFAQ(null);
    reset(emptyValues);
  };

  const onSubmit = async (values: FAQFormValues) => {
    setErrorMessage('');

    try {
      const payload = {
        questionId: values.questionId.trim(),
        questionEn: values.questionEn.trim(),
        answerId: values.answerId.trim(),
        answerEn: values.answerEn.trim(),
        isActive: values.isActive,
      };

      if (editingFAQ) {
        await contentApi.updateFAQ(editingFAQ.id, payload, token || undefined);
        await swal.success(t('updatedTitle'), t('updatedMessage'));
      } else {
        await contentApi.createFAQ(payload, token || undefined);
        await swal.success(t('createdTitle'), t('createdMessage'));
      }

      setIsFormOpen(false);
      setEditingFAQ(null);
      reset(emptyValues);
      await fetchFAQs();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : t('genericError'));
    }
  };

  const toggleStatus = async (faq: AdminFAQ) => {
    const nextActive = !faq.isActive;
    const confirmation = await swal.confirm(
      nextActive ? t('activateConfirmTitle') : t('deactivateConfirmTitle'),
      nextActive ? t('activateConfirmMessage', { question: faq.questionId }) : t('deactivateConfirmMessage', { question: faq.questionId })
    );
    if (!confirmation.isConfirmed) return;

    setBusyId(faq.id);
    try {
      await contentApi.updateFAQ(faq.id, { isActive: nextActive }, token || undefined);
      swal.toast(nextActive ? t('activated') : t('deactivated'), 'success');
      await fetchFAQs();
    } catch (error) {
      swal.error(t('updateErrorTitle'), error instanceof Error ? error.message : t('genericError'));
    } finally {
      setBusyId('');
    }
  };

  const deleteFAQ = async (faq: AdminFAQ) => {
    const confirmation = await swal.delete(faq.questionId);
    if (!confirmation.isConfirmed) return;

    setBusyId(faq.id);
    try {
      await contentApi.deleteFAQ(faq.id, token || undefined);
      swal.toast(t('deleted'), 'success');
      await fetchFAQs();
    } catch (error) {
      swal.error(t('deleteErrorTitle'), error instanceof Error ? error.message : t('genericError'));
    } finally {
      setBusyId('');
    }
  };

  const moveFAQ = async (faq: AdminFAQ, direction: 'up' | 'down') => {
    const currentIndex = faqs.findIndex((item) => item.id === faq.id);
    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    if (currentIndex < 0 || targetIndex < 0 || targetIndex >= faqs.length || busyId) return;

    const nextFAQs = [...faqs];
    [nextFAQs[currentIndex], nextFAQs[targetIndex]] = [nextFAQs[targetIndex], nextFAQs[currentIndex]];
    setFaqs(nextFAQs);
    setBusyId(faq.id);

    try {
      await contentApi.reorderFAQs(nextFAQs.map((item, index) => ({ id: item.id, order: index })), token || undefined);
      swal.toast(t('reordered'), 'success');
    } catch (error) {
      setFaqs(faqs);
      swal.error(t('reorderErrorTitle'), error instanceof Error ? error.message : t('genericError'));
    } finally {
      setBusyId('');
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
        {!isFormOpen && <button type="button" className={styles.primaryButton} onClick={openCreateForm}><Plus size={18} aria-hidden="true" />{t('createFAQ')}</button>}
      </header>

      {errorMessage && <p className={styles.errorState} role="alert">{errorMessage}</p>}

      {isFormOpen && (
        <section className={styles.formCard} aria-labelledby="faq-form-title">
          <div className={styles.formHeader}>
            <div>
              <p className={styles.eyebrow}>{t('formEyebrow')}</p>
              <h2 id="faq-form-title">{editingFAQ ? t('editTitle') : t('createTitle')}</h2>
              <p>{t('formDescription')}</p>
            </div>
            <button type="button" className={styles.iconButton} onClick={closeForm} disabled={isSubmitting} aria-label={t('closeForm')}>
              <X size={19} aria-hidden="true" />
            </button>
          </div>

          <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
            <div className={styles.languageGrid}>
              <div className={styles.languageColumn}>
                <span className={styles.languageLabel}>{t('indonesianLabel')}</span>
                <label className={styles.fieldGroup}>
                  <span className={styles.fieldLabel}>{t('questionId')}</span>
                  <input {...register('questionId')} className={`${styles.input} ${errors.questionId ? styles.fieldError : ''}`} placeholder={t('questionIdPlaceholder')} aria-invalid={Boolean(errors.questionId)} />
                  {errors.questionId && <span className={styles.errorText}>{errors.questionId.message}</span>}
                </label>
                <label className={styles.fieldGroup}>
                  <span className={styles.fieldLabel}>{t('answerId')}</span>
                  <textarea {...register('answerId')} className={`${styles.textarea} ${errors.answerId ? styles.fieldError : ''}`} rows={6} placeholder={t('answerIdPlaceholder')} aria-invalid={Boolean(errors.answerId)} />
                  {errors.answerId && <span className={styles.errorText}>{errors.answerId.message}</span>}
                </label>
              </div>
              <div className={styles.languageColumn}>
                <span className={styles.languageLabel}>{t('englishLabel')}</span>
                <label className={styles.fieldGroup}>
                  <span className={styles.fieldLabel}>{t('questionEn')}</span>
                  <input {...register('questionEn')} className={`${styles.input} ${errors.questionEn ? styles.fieldError : ''}`} placeholder={t('questionEnPlaceholder')} aria-invalid={Boolean(errors.questionEn)} />
                  {errors.questionEn && <span className={styles.errorText}>{errors.questionEn.message}</span>}
                </label>
                <label className={styles.fieldGroup}>
                  <span className={styles.fieldLabel}>{t('answerEn')}</span>
                  <textarea {...register('answerEn')} className={`${styles.textarea} ${errors.answerEn ? styles.fieldError : ''}`} rows={6} placeholder={t('answerEnPlaceholder')} aria-invalid={Boolean(errors.answerEn)} />
                  {errors.answerEn && <span className={styles.errorText}>{errors.answerEn.message}</span>}
                </label>
              </div>
            </div>

            <label className={styles.toggleCard}>
              <input type="checkbox" {...register('isActive')} />
              <span className={styles.checkboxVisual}><Check size={14} aria-hidden="true" /></span>
              <span><strong>{t('activeFAQ')}</strong><small>{t('activeFAQHint')}</small></span>
            </label>

            <div className={styles.formActions}>
              <button type="button" className={styles.secondaryButton} onClick={closeForm} disabled={isSubmitting}>{t('cancel')}</button>
              <button type="submit" className={styles.primaryButton} disabled={isSubmitting}>{isSubmitting ? t('saving') : t('save')}</button>
            </div>
          </form>
        </section>
      )}

      <section className={styles.listSection} aria-labelledby="faq-list-title">
        <div className={styles.listHeader}>
          <div>
            <h2 id="faq-list-title">{t('listTitle')}</h2>
            <p>{t('listDescription')}</p>
          </div>
          <span className={styles.countBadge}>{faqs.length} {t('itemsLabel')}</span>
        </div>

        {isLoading ? (
          <div className={styles.stateMessage} role="status">{t('loading')}</div>
        ) : faqs.length === 0 ? (
          <div className={styles.emptyState}><HelpCircle size={30} aria-hidden="true" /><strong>{t('emptyTitle')}</strong><p>{t('emptyDescription')}</p></div>
        ) : (
          <div className={styles.faqList}>
            {faqs.map((faq, index) => {
              const isBusy = busyId === faq.id;
              return (
                <article key={faq.id} className={`${styles.faqCard} ${!faq.isActive ? styles.inactiveCard : ''}`}>
                  <div className={styles.orderColumn}>
                    <span>{index + 1}</span>
                    <div className={styles.orderButtons}>
                      <button type="button" onClick={() => void moveFAQ(faq, 'up')} disabled={index === 0 || Boolean(busyId)} aria-label={t('moveUp')}><ArrowUp size={15} aria-hidden="true" /></button>
                      <button type="button" onClick={() => void moveFAQ(faq, 'down')} disabled={index === faqs.length - 1 || Boolean(busyId)} aria-label={t('moveDown')}><ArrowDown size={15} aria-hidden="true" /></button>
                    </div>
                  </div>
                  <div className={styles.faqContent}>
                    <div className={styles.faqHeader}>
                      <span className={`${styles.statusBadge} ${faq.isActive ? styles.active : styles.inactive}`}>{faq.isActive ? t('activeStatus') : t('inactiveStatus')}</span>
                      <span className={styles.faqMeta}>{t('orderLabel', { order: index + 1 })}</span>
                    </div>
                    <div className={styles.answerGrid}>
                      <div><span className={styles.languageLabel}>{t('indonesianLabel')}</span><h3>{faq.questionId}</h3><p>{faq.answerId}</p></div>
                      <div><span className={styles.languageLabel}>{t('englishLabel')}</span><h3>{faq.questionEn}</h3><p>{faq.answerEn}</p></div>
                    </div>
                  </div>
                  <div className={styles.actionColumn}>
                    <button type="button" className={styles.actionButton} onClick={() => openEditForm(faq)} disabled={Boolean(busyId)}><Edit3 size={16} aria-hidden="true" /><span>{t('edit')}</span></button>
                    <button type="button" className={styles.actionButton} onClick={() => void toggleStatus(faq)} disabled={isBusy || Boolean(busyId && !isBusy)}><Check size={16} aria-hidden="true" /><span>{faq.isActive ? t('deactivate') : t('activate')}</span></button>
                    <button type="button" className={`${styles.actionButton} ${styles.deleteButton}`} onClick={() => void deleteFAQ(faq)} disabled={isBusy || Boolean(busyId && !isBusy)}><Trash2 size={16} aria-hidden="true" /><span>{t('delete')}</span></button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
