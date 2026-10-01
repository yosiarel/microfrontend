'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import { Search, ShieldCheck, UserCheck, UserPlus, UserRound, UserX } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { adminApi, AdminUser } from '@cheerfully/domains/admin';
import { useAuthStore } from '@cheerfully/shared/state/authStore';
import { formatDate } from '@cheerfully/shared/lib/formatters';
import { swal } from '@cheerfully/shared/lib/sweetalert';
import styles from './AdminUsersPage.module.css';

const PAGE_LIMIT = 20;

const createUserSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(8),
  phone: z.string().optional(),
  role: z.enum(['CUSTOMER', 'SUPER_ADMIN', 'OPERATIONS_ADMIN', 'CONTENT_ADMIN']),
});

type CreateUserFormValues = z.infer<typeof createUserSchema>;

interface PaginationState {
  page: number;
  total: number;
  totalPages: number;
}

export default function AdminUsersPage() {
  const locale = useLocale();
  const t = useTranslations('admin.users');
  const token = useAuthStore((state) => state.token);
  const currentUser = useAuthStore((state) => state.user);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<PaginationState>({ page: 1, total: 0, totalPages: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const {
    register: registerUser,
    handleSubmit: handleCreateSubmit,
    reset: resetCreateForm,
    formState: { errors: createErrors, isSubmitting: isCreating },
  } = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: { name: '', email: '', password: '', phone: '', role: 'CUSTOMER' },
  });

  const getRoleLabel = (role: AdminUser['role']) => {
    switch (role) {
      case 'SUPER_ADMIN': return t('superAdminRole');
      case 'OPERATIONS_ADMIN': return t('operationsAdminRole');
      case 'CONTENT_ADMIN': return t('contentAdminRole');
      default: return t('customerRole');
    }
  };

  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');

    try {
      const response = await adminApi.getAllUsers(
        { page, limit: PAGE_LIMIT, role: roleFilter, search: appliedSearch },
        token || undefined
      );
      setUsers(response.data || []);
      setPagination({
        page: response.pagination?.page || page,
        total: response.pagination?.total || 0,
        totalPages: response.pagination?.totalPages || 1,
      });
    } catch (error) {
      setUsers([]);
      setErrorMessage(error instanceof Error ? error.message : t('genericError'));
    } finally {
      setIsLoading(false);
    }
  }, [appliedSearch, page, roleFilter, t, token]);

  useEffect(() => {
    void fetchUsers();
  }, [fetchUsers]);

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPage(1);
    setAppliedSearch(searchInput.trim());
  };

  const handleCreateUser = async (values: CreateUserFormValues) => {
    try {
      await adminApi.createUser(values, token || undefined);
      resetCreateForm();
      swal.toast(t('created'), 'success');
      await fetchUsers();
    } catch (error) {
      swal.error(t('createErrorTitle'), error instanceof Error ? error.message : t('genericError'));
    }
  };

  const handleRoleChange = async (user: AdminUser, nextRole: AdminUser['role']) => {
    if (user.role === nextRole || user.id === currentUser?.id) return;

    const confirmation = await swal.confirm(
      t('roleConfirmTitle'),
      t('roleConfirmMessage', { name: user.name, role: getRoleLabel(nextRole) })
    );

    if (!confirmation.isConfirmed) {
      return;
    }

    try {
      await adminApi.updateUserRole(user.id, nextRole, token || undefined);
      swal.toast(t('roleUpdated'), 'success');
      await fetchUsers();
    } catch (error) {
      swal.error(t('updateErrorTitle'), error instanceof Error ? error.message : t('genericError'));
      await fetchUsers();
    }
  };

  const handleStatusChange = async (user: AdminUser) => {
    if (user.id === currentUser?.id) return;

    const nextStatus = !user.isActive;
    const confirmation = await swal.confirm(
      nextStatus ? t('activateConfirmTitle') : t('deactivateConfirmTitle'),
      nextStatus ? t('activateConfirmMessage', { name: user.name }) : t('deactivateConfirmMessage', { name: user.name })
    );

    if (!confirmation.isConfirmed) return;

    try {
      await adminApi.updateUserStatus(user.id, nextStatus, token || undefined);
      swal.toast(nextStatus ? t('activated') : t('deactivated'), 'success');
      await fetchUsers();
    } catch (error) {
      swal.error(t('updateErrorTitle'), error instanceof Error ? error.message : t('genericError'));
    }
  };

  const resetFilters = () => {
    setSearchInput('');
    setAppliedSearch('');
    setRoleFilter('');
    setPage(1);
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
          <strong>{pagination.total}</strong>
          <span>{t('totalUsersLabel')}</span>
        </div>
      </header>

      <section className={`${styles.card} ${styles.createCard}`}>
        <div className={styles.createHeader}>
          <div>
            <p className={styles.createEyebrow}>{t('createEyebrow')}</p>
            <h2 className={styles.createTitle}>{t('createTitle')}</h2>
            <p className={styles.createDescription}>{t('createDescription')}</p>
          </div>
          <UserPlus size={24} aria-hidden="true" />
        </div>
        <form className={styles.createForm} onSubmit={handleCreateSubmit(handleCreateUser)}>
          <label className={styles.formField}>
            <span>{t('nameLabel')}</span>
            <input {...registerUser('name')} placeholder={t('namePlaceholder')} />
            {createErrors.name && <small className={styles.fieldError}>{t('invalidField')}</small>}
          </label>
          <label className={styles.formField}>
            <span>{t('emailLabel')}</span>
            <input type="email" {...registerUser('email')} placeholder={t('emailPlaceholder')} />
            {createErrors.email && <small className={styles.fieldError}>{t('invalidField')}</small>}
          </label>
          <label className={styles.formField}>
            <span>{t('passwordLabel')}</span>
            <input type="password" {...registerUser('password')} placeholder={t('passwordPlaceholder')} />
            {createErrors.password && <small className={styles.fieldError}>{t('invalidField')}</small>}
          </label>
          <label className={styles.formField}>
            <span>{t('phoneLabel')}</span>
            <input {...registerUser('phone')} placeholder={t('phonePlaceholder')} />
          </label>
          <label className={styles.formField}>
            <span>{t('roleLabel')}</span>
            <select {...registerUser('role')}>
              <option value="CUSTOMER">{t('customerRole')}</option>
              <option value="SUPER_ADMIN">{t('superAdminRole')}</option>
              <option value="OPERATIONS_ADMIN">{t('operationsAdminRole')}</option>
              <option value="CONTENT_ADMIN">{t('contentAdminRole')}</option>
            </select>
          </label>
          <button type="submit" className={styles.filterButton} disabled={isCreating}>
            {isCreating ? t('creating') : t('createButton')}
          </button>
        </form>
      </section>

      <section className={styles.card} aria-label={t('filterLabel')}>
        <form className={styles.filters} onSubmit={handleSearch}>
          <label className={styles.searchField}>
            <span className={styles.visuallyHidden}>{t('searchLabel')}</span>
            <Search size={18} aria-hidden="true" />
            <input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder={t('searchPlaceholder')} />
          </label>
          <label className={styles.selectField}>
            <span className={styles.visuallyHidden}>{t('roleFilterLabel')}</span>
            <select value={roleFilter} onChange={(event) => { setRoleFilter(event.target.value); setPage(1); }}>
              <option value="">{t('allRoles')}</option>
              <option value="CUSTOMER">{t('customerRole')}</option>
              <option value="SUPER_ADMIN">{t('superAdminRole')}</option>
              <option value="OPERATIONS_ADMIN">{t('operationsAdminRole')}</option>
              <option value="CONTENT_ADMIN">{t('contentAdminRole')}</option>
            </select>
          </label>
          <button type="submit" className={styles.filterButton}>{t('searchButton')}</button>
          <button type="button" className={styles.resetButton} onClick={resetFilters}>{t('resetButton')}</button>
        </form>
        <p className={styles.filterHint}>{t('selfNotice')}</p>
      </section>

      {errorMessage && <p className={styles.errorState} role="alert">{errorMessage}</p>}

      <section className={styles.card}>
        {isLoading ? (
          <div className={styles.stateMessage} role="status">{t('loading')}</div>
        ) : users.length === 0 ? (
          <div className={styles.emptyState}>
            <UserRound size={30} aria-hidden="true" />
            <strong>{t('emptyTitle')}</strong>
            <p>{t('emptyDescription')}</p>
          </div>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <caption className={styles.visuallyHidden}>{t('tableCaption')}</caption>
              <thead>
                <tr>
                  <th>{t('userColumn')}</th>
                  <th>{t('roleColumn')}</th>
                  <th>{t('ordersColumn')}</th>
                  <th>{t('reviewsColumn')}</th>
                  <th>{t('statusColumn')}</th>
                  <th>{t('joinedColumn')}</th>
                  <th>{t('actionsColumn')}</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => {
                  const isSelf = user.id === currentUser?.id;
                  const initials = user.name.trim().slice(0, 1).toUpperCase();

                  return (
                    <tr key={user.id}>
                      <td data-label={t('userColumn')}>
                        <div className={styles.userCell}>
                          {user.avatar ? <Image src={user.avatar} alt="" className={styles.avatar} width={48} height={48} /> : <span className={styles.avatarFallback}>{initials}</span>}
                          <div>
                            <strong>{user.name}</strong>
                            <span>{user.email}</span>
                            {isSelf && <small>{t('youLabel')}</small>}
                          </div>
                        </div>
                      </td>
                      <td data-label={t('roleColumn')}>
                        <label className={styles.roleControl}>
                          <ShieldCheck size={15} aria-hidden="true" />
                          <span className={styles.visuallyHidden}>{t('changeRoleLabel', { name: user.name })}</span>
                            <select
                              value={user.role}
                              disabled={isSelf || user.role === 'CUSTOMER'}
                              title={user.role === 'CUSTOMER' ? t('customerRoleLocked') : undefined}
                              onChange={(event) => void handleRoleChange(user, event.target.value as AdminUser['role'])}
                            >
                            <option value="CUSTOMER">{t('customerRole')}</option>
                            <option value="SUPER_ADMIN">{t('superAdminRole')}</option>
                            <option value="OPERATIONS_ADMIN">{t('operationsAdminRole')}</option>
                            <option value="CONTENT_ADMIN">{t('contentAdminRole')}</option>
                          </select>
                        </label>
                      </td>
                      <td data-label={t('ordersColumn')}>{user._count.orders}</td>
                      <td data-label={t('reviewsColumn')}>{user._count.reviews}</td>
                      <td data-label={t('statusColumn')}>
                        <span className={`${styles.statusBadge} ${user.isActive ? styles.active : styles.inactive}`}>
                          {user.isActive ? t('activeStatus') : t('inactiveStatus')}
                        </span>
                      </td>
                      <td data-label={t('joinedColumn')}>{formatDate(user.createdAt, locale)}</td>
                      <td data-label={t('actionsColumn')}>
                        <button type="button" className={styles.statusButton} disabled={isSelf} onClick={() => void handleStatusChange(user)}>
                          {user.isActive ? <UserX size={15} aria-hidden="true" /> : <UserCheck size={15} aria-hidden="true" />}
                          <span>{user.isActive ? t('deactivate') : t('activate')}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {!isLoading && users.length > 0 && (
          <nav className={styles.pagination} aria-label={t('paginationLabel')}>
            <button type="button" onClick={() => setPage((currentPage) => currentPage - 1)} disabled={page <= 1}>{t('previous')}</button>
            <span>{t('pageOf', { page: pagination.page, totalPages: pagination.totalPages })}</span>
            <button type="button" onClick={() => setPage((currentPage) => currentPage + 1)} disabled={page >= pagination.totalPages}>{t('next')}</button>
          </nav>
        )}
      </section>
    </div>
  );
}
