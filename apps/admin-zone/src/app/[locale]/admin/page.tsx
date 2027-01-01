'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ZoneAwareLink as Link } from '@cheerfully/shared/components/navigation/ZoneAwareLink';
import { useLocale, useTranslations } from 'next-intl';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  CreditCard,
  DollarSign,
  MessageCircle,
  Package,
  PackageCheck,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCurrency, formatDate } from '@cheerfully/shared/lib/formatters';
import { adminApi, DashboardStats } from '@cheerfully/domains/admin';
import { useAuthStore } from '@cheerfully/shared/state/authStore';
import styles from './AdminDashboard.module.css';

const STATUS_COLORS = ['#E8A0BF', '#8EC5D6', '#F6C85F', '#A8D5BA', '#9B8AFB', '#E57373'];

export default function AdminDashboardPage() {
  const locale = useLocale();
  const t = useTranslations('admin.dashboard');
  const token = useAuthStore((state) => state.token);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadStats = useCallback(async () => {
    const currentToken = token || useAuthStore.getState().token;
    if (!currentToken) return;

    setIsRefreshing(true);
    try {
      const data = await adminApi.getStats(currentToken);
      setStats(data);
    } catch {
      setStats(null);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    const currentToken = token || useAuthStore.getState().token;
    if (currentToken) {
      void loadStats();
    } else {
      const timer = setTimeout(() => {
        const lateToken = useAuthStore.getState().token;
        if (lateToken) {
          void loadStats();
        } else {
          setIsLoading(false);
        }
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [token, loadStats]);

  const statusLabels = useMemo(() => ({
    PENDING: t('statuses.pending'),
    CONFIRMED: t('statuses.confirmed'),
    PROCESSING: t('statuses.processing'),
    SHIPPED: t('statuses.shipped'),
    DELIVERED: t('statuses.delivered'),
    CANCELLED: t('statuses.cancelled'),
  }), [t]);

  const statusData = useMemo(() => (
    Object.entries(stats?.orderStatusBreakdown || {}).map(([status, value]) => ({
      name: statusLabels[status as keyof typeof statusLabels] || status,
      value,
    }))
  ), [stats?.orderStatusBreakdown, statusLabels]);

  const formatTrendDate = (value: string) => new Intl.DateTimeFormat(
    locale === 'id' ? 'id-ID' : 'en-US',
    { day: 'numeric', month: 'short' }
  ).format(new Date(`${value}T00:00:00Z`));

  const formatCompactCurrency = (value: number) => {
    if (value >= 1_000_000) return `Rp${(value / 1_000_000).toFixed(1)} jt`;
    if (value >= 1_000) return `Rp${Math.round(value / 1_000)} rb`;
    return `Rp${value}`;
  };

  if (isLoading) {
    return (
      <div className={styles.loadingState}>
        <div className={styles.loadingPulse} />
        <p>{t('loading')}</p>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className={styles.errorState}>
        <h2>{t('errorTitle')}</h2>
        <p>{t('errorMessage')}</p>
        <button type="button" className={styles.refreshButton} onClick={() => void loadStats()}>
          <RefreshCw size={16} />
          {t('retry')}
        </button>
      </div>
    );
  }

  const actionItems = [
    { label: t('actions.pendingOrders'), value: stats.pendingActions.pendingOrders, icon: <Clock3 size={18} />, href: `/${locale}/admin/orders?status=PENDING`, tone: styles.actionRose },
    { label: t('actions.awaitingPayment'), value: stats.pendingActions.awaitingPayment, icon: <CreditCard size={18} />, href: `/${locale}/admin/orders?paymentStatus=AWAITING_CONFIRMATION`, tone: styles.actionBlue },
    { label: t('actions.unreadMessages'), value: stats.pendingActions.unreadMessages, icon: <MessageCircle size={18} />, href: `/${locale}/admin/messages`, tone: styles.actionPurple },
    { label: t('actions.lowStock'), value: stats.pendingActions.lowStockProducts, icon: <AlertTriangle size={18} />, href: `/${locale}/admin/products`, tone: styles.actionOrange },
  ];

  return (
    <div className={styles.dashboard}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>{t('eyebrow')}</p>
          <h1 className={styles.title}>{t('title')}</h1>
          <p className={styles.subtitle}>{t('subtitle')}</p>
        </div>
        <button type="button" className={styles.refreshButton} onClick={() => void loadStats()} disabled={isRefreshing}>
          <RefreshCw size={16} className={isRefreshing ? styles.spin : ''} />
          <span>{isRefreshing ? t('refreshing') : t('refresh')}</span>
        </button>
      </header>

      <div className={styles.statsGrid}>
        <div className={styles.statCard}><div className={`${styles.statIcon} ${styles.iconRevenue}`}><DollarSign size={22} /></div><div className={styles.statInfo}><span className={styles.statLabel}>{t('stats.revenue')}</span><span className={styles.statValue}>{formatCurrency(stats.totalRevenue)}</span><span className={styles.statHint}><TrendingUp size={13} /> {t('stats.allTime')}</span></div></div>
        <div className={styles.statCard}><div className={`${styles.statIcon} ${styles.iconOrders}`}><Package size={22} /></div><div className={styles.statInfo}><span className={styles.statLabel}>{t('stats.orders')}</span><span className={styles.statValue}>{stats.totalOrders}</span><span className={styles.statHint}>{stats.pendingActions.pendingOrders} {t('stats.needAction')}</span></div></div>
        <div className={styles.statCard}><div className={`${styles.statIcon} ${styles.iconProducts}`}><ShoppingBag size={22} /></div><div className={styles.statInfo}><span className={styles.statLabel}>{t('stats.products')}</span><span className={styles.statValue}>{stats.totalProducts}</span><span className={styles.statHint}>{stats.pendingActions.lowStockProducts} {t('stats.lowStock')}</span></div></div>
        <div className={styles.statCard}><div className={`${styles.statIcon} ${styles.iconUsers}`}><Users size={22} /></div><div className={styles.statInfo}><span className={styles.statLabel}>{t('stats.customers')}</span><span className={styles.statValue}>{stats.totalUsers}</span><span className={styles.statHint}>{t('stats.registered')}</span></div></div>
      </div>

      <div className={styles.chartGrid}>
        <section className={styles.card}>
          <div className={styles.cardHeader}><div><h2 className={styles.cardTitle}>{t('revenueChart.title')}</h2><p className={styles.cardDescription}>{t('revenueChart.description')}</p></div><span className={styles.periodBadge}>{t('last30Days')}</span></div>
          <div className={styles.chartFrame}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.revenueTrend} margin={{ top: 12, right: 8, left: 0, bottom: 0 }}>
                <defs><linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#E8A0BF" stopOpacity={0.38} /><stop offset="95%" stopColor="#E8A0BF" stopOpacity={0.02} /></linearGradient></defs>
                <CartesianGrid strokeDasharray="4 4" stroke="#E8E4E8" vertical={false} />
                <XAxis dataKey="date" tickFormatter={formatTrendDate} tick={{ fontSize: 11, fill: '#777384' }} tickLine={false} axisLine={false} />
                <YAxis tickFormatter={formatCompactCurrency} tick={{ fontSize: 11, fill: '#777384' }} tickLine={false} axisLine={false} width={62} />
                <Tooltip labelFormatter={(value) => formatTrendDate(String(value))} formatter={(value) => formatCurrency(Number(value))} contentStyle={{ borderRadius: 12, border: '1px solid #F0E6EB', boxShadow: '0 8px 24px rgba(45,45,63,.1)' }} />
                <Area type="monotone" dataKey="revenue" name={t('revenueChart.revenue')} stroke="#D887AD" strokeWidth={3} fill="url(#revenueFill)" activeDot={{ r: 5 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className={styles.card}>
          <div className={styles.cardHeader}><div><h2 className={styles.cardTitle}>{t('statusChart.title')}</h2><p className={styles.cardDescription}>{t('statusChart.description')}</p></div></div>
          <div className={`${styles.chartFrame} ${styles.donutFrame}`}>
            {statusData.length === 0 ? <div className={styles.emptyChart}><CheckCircle2 size={30} /><span>{t('statusChart.empty')}</span></div> : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statusData} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="78%" paddingAngle={3} stroke="none">{statusData.map((entry, index) => <Cell key={entry.name} fill={STATUS_COLORS[index % STATUS_COLORS.length]} />)}</Pie>
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #F0E6EB', boxShadow: '0 8px 24px rgba(45,45,63,.1)' }} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>
      </div>

      <div className={styles.contentGrid}>
        <section className={styles.card}>
          <div className={styles.cardHeader}><div><h2 className={styles.cardTitle}>{t('topProducts.title')}</h2><p className={styles.cardDescription}>{t('topProducts.description')}</p></div><PackageCheck size={20} className={styles.cardAccent} /></div>
          <div className={styles.barChartFrame}>
            {stats.topProducts.length === 0 ? <div className={styles.emptyChart}><PackageCheck size={30} /><span>{t('topProducts.empty')}</span></div> : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.topProducts} layout="vertical" margin={{ top: 0, right: 12, left: 8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="4 4" horizontal={false} stroke="#E8E4E8" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#777384' }} tickLine={false} axisLine={false} />
                  <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11, fill: '#5E5969' }} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #F0E6EB', boxShadow: '0 8px 24px rgba(45,45,63,.1)' }} />
                  <Bar dataKey="units" name={t('topProducts.units')} fill="#8EC5D6" radius={[0, 8, 8, 0]} barSize={22} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className={styles.card}>
          <div className={styles.cardHeader}><div><h2 className={styles.cardTitle}>{t('actions.title')}</h2><p className={styles.cardDescription}>{t('actions.description')}</p></div><ArrowUpRight size={20} className={styles.cardAccent} /></div>
          <div className={styles.actionList}>{actionItems.map((item) => <Link href={item.href} key={item.label} className={`${styles.actionItem} ${item.tone}`}><span className={styles.actionIcon}>{item.icon}</span><span className={styles.actionLabel}>{item.label}</span><strong>{item.value}</strong><ArrowUpRight size={15} /></Link>)}</div>
        </section>
      </div>

      <div className={styles.sectionGrid}>
        <section className={styles.card}>
          <div className={styles.cardHeader}><div><h2 className={styles.cardTitle}>{t('recentOrders.title')}</h2><p className={styles.cardDescription}>{t('recentOrders.description')}</p></div><Link href={`/${locale}/admin/orders`} className={styles.textLink}>{t('viewAll')} <ArrowUpRight size={14} /></Link></div>
          {stats.recentOrders.length === 0 ? <div className={styles.emptyState}><Package size={28} /><span>{t('recentOrders.empty')}</span></div> : <div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>{t('recentOrders.order')}</th><th>{t('recentOrders.customer')}</th><th>{t('recentOrders.total')}</th><th>{t('recentOrders.status')}</th><th>{t('recentOrders.date')}</th></tr></thead><tbody>{stats.recentOrders.map((order) => <tr key={order.id}><td data-label={t('recentOrders.order')}><Link href={`/${locale}/admin/orders`} className={styles.orderLink}>{order.orderNumber}</Link></td><td data-label={t('recentOrders.customer')}>{order.user?.name || t('recentOrders.guest')}</td><td data-label={t('recentOrders.total')}>{formatCurrency(order.totalAmount)}</td><td data-label={t('recentOrders.status')}><span className={styles.badge}>{statusLabels[order.status as keyof typeof statusLabels] || order.status}</span></td><td data-label={t('recentOrders.date')}>{formatDate(order.createdAt, locale)}</td></tr>)}</tbody></table></div>}
        </section>

        <section className={styles.card}>
          <div className={styles.cardHeader}><div><h2 className={styles.cardTitle}>{t('lowStock.title')}</h2><p className={styles.cardDescription}>{t('lowStock.description')}</p></div><AlertTriangle size={20} className={styles.warningAccent} /></div>
          {stats.lowStockProducts.length === 0 ? <div className={styles.emptyState}><CheckCircle2 size={28} /><span>{t('lowStock.empty')}</span></div> : <div className={styles.stockList}>{stats.lowStockProducts.map((product) => <Link href={`/${locale}/admin/products`} key={product.id} className={styles.stockItem}><span className={styles.stockProduct}>{product.nameId}<small>{product.sku || t('lowStock.noSku')}</small></span><span className={styles.stockValue}>{product.stock}<small>{t('lowStock.remaining')}</small></span></Link>)}</div>}
        </section>
      </div>
    </div>
  );
}
