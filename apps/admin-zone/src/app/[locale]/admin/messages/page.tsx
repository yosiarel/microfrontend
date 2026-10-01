'use client';

import { useCallback, useEffect, useState } from 'react';
import { Mail, MessageCircle, Send, UserRound } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { SupportMessage, SupportMessageStatus, supportApi } from '@cheerfully/domains/support';
import { useAuthStore } from '@cheerfully/shared/state/authStore';
import { formatDate } from '@cheerfully/shared/lib/formatters';
import { swal } from '@cheerfully/shared/lib/sweetalert';
import styles from './AdminMessagesPage.module.css';

const statuses: Array<SupportMessageStatus | 'ALL'> = ['ALL', 'UNREAD', 'READ', 'REPLIED'];

export default function AdminMessagesPage() {
  const t = useTranslations('admin.messages');
  const token = useAuthStore((state) => state.token);
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [statusFilter, setStatusFilter] = useState<SupportMessageStatus | 'ALL'>('ALL');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [savingId, setSavingId] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const fetchMessages = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');

    try {
      const response = await supportApi.getMessages(
        { status: statusFilter === 'ALL' ? undefined : statusFilter },
        token || undefined,
      );
      setMessages(response.data || []);
    } catch (error) {
      setMessages([]);
      setErrorMessage(error instanceof Error ? error.message : t('genericError'));
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, t, token]);

  useEffect(() => {
    void fetchMessages();
  }, [fetchMessages]);

  const markAsRead = async (message: SupportMessage) => {
    if (message.status !== 'UNREAD') return;
    setSavingId(message.id);
    try {
      await supportApi.updateMessageStatus(message.id, 'READ', token || undefined);
      await fetchMessages();
    } catch (error) {
      swal.error(t('updateErrorTitle'), error instanceof Error ? error.message : t('genericError'));
    } finally {
      setSavingId('');
    }
  };

  const sendReply = async (message: SupportMessage) => {
    const reply = replyDrafts[message.id]?.trim();
    if (!reply) return;

    setSavingId(message.id);
    try {
      await supportApi.replyToMessage(message.id, reply, token || undefined);
      setReplyDrafts((current) => ({ ...current, [message.id]: '' }));
      swal.toast(t('replySent'), 'success');
      await fetchMessages();
    } catch (error) {
      swal.error(t('replyErrorTitle'), error instanceof Error ? error.message : t('genericError'));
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
          <strong>{messages.filter((message) => message.status === 'UNREAD').length}</strong>
          <span>{t('unreadCount')}</span>
        </div>
      </header>

      <div className={styles.filters} role="group" aria-label={t('filterLabel')}>
        {statuses.map((status) => (
          <button
            key={status}
            type="button"
            className={statusFilter === status ? styles.filterActive : ''}
            onClick={() => setStatusFilter(status)}
          >
            {t(status === 'ALL' ? 'allFilter' : `${status.toLowerCase()}Filter`)}
          </button>
        ))}
      </div>

      {errorMessage && <p className={styles.errorState} role="alert">{errorMessage}</p>}

      {isLoading ? (
        <section className={styles.stateCard} role="status">{t('loading')}</section>
      ) : messages.length === 0 ? (
        <section className={styles.stateCard}>
          <Mail size={32} aria-hidden="true" />
          <strong>{t('emptyTitle')}</strong>
          <p>{t('emptyDescription')}</p>
        </section>
      ) : (
        <section className={styles.list} aria-label={t('listLabel')}>
          {messages.map((message) => {
            const isSaving = savingId === message.id;
            return (
              <article key={message.id} className={`${styles.messageCard} ${message.status === 'UNREAD' ? styles.unreadCard : ''}`}>
                <header className={styles.cardHeader}>
                  <div className={styles.sender}>
                    <span className={styles.avatar}><UserRound size={18} aria-hidden="true" /></span>
                    <div>
                      <strong>{message.name}</strong>
                      <a href={`mailto:${message.email}`}>{message.email}</a>
                    </div>
                  </div>
                  <div className={styles.meta}>
                    <span className={`${styles.status} ${styles[message.status.toLowerCase()]}`}>{t(`${message.status.toLowerCase()}Status`)}</span>
                    <time dateTime={message.createdAt}>{formatDate(message.createdAt)}</time>
                  </div>
                </header>

                <div
                  className={styles.messageBody}
                  role={message.status === 'UNREAD' ? 'button' : undefined}
                  tabIndex={message.status === 'UNREAD' ? 0 : undefined}
                  aria-label={message.status === 'UNREAD' ? t('markReadLabel') : undefined}
                  onClick={() => void markAsRead(message)}
                  onKeyDown={(event) => {
                    if (message.status === 'UNREAD' && (event.key === 'Enter' || event.key === ' ')) {
                      event.preventDefault();
                      void markAsRead(message);
                    }
                  }}
                >
                  <h2>{message.subject}</h2>
                  <p>{message.message}</p>
                </div>

                {message.reply && <p className={styles.previousReply}><strong>{t('previousReply')}:</strong> {message.reply}</p>}

                <footer className={styles.replyArea}>
                  <label className={styles.replyField}>
                    <span className={styles.visuallyHidden}>{t('replyLabel', { name: message.name })}</span>
                    <MessageCircle size={17} aria-hidden="true" />
                    <textarea
                      rows={2}
                      value={replyDrafts[message.id] || ''}
                      onChange={(event) => setReplyDrafts((current) => ({ ...current, [message.id]: event.target.value }))}
                      placeholder={t('replyPlaceholder')}
                    />
                  </label>
                  <button type="button" className={styles.replyButton} onClick={() => void sendReply(message)} disabled={isSaving || !replyDrafts[message.id]?.trim()}>
                    <Send size={16} aria-hidden="true" />
                    <span>{isSaving ? t('sending') : t('sendReply')}</span>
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
