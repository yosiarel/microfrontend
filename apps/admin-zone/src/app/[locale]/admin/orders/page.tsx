'use client';

import { useCallback, useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { ExternalLink, X } from 'lucide-react';
import { formatCurrency, formatDate } from '@cheerfully/shared/lib/formatters';
import { swal } from '@cheerfully/shared/lib/sweetalert';
import { operationsApi } from '@cheerfully/domains/operations';
import type { AdminOrder } from '@cheerfully/domains/operations/types';
import { useAuthStore } from '@cheerfully/shared/state/authStore';
import styles from './AdminOrdersPage.module.css';

interface OrderFilters {
  status?: string;
  paymentStatus?: string;
}

const getInitialFilters = (): OrderFilters => {
  if (typeof window === 'undefined') return {};
  const params = new URLSearchParams(window.location.search);
  return {
    status: params.get('status') || undefined,
    paymentStatus: params.get('paymentStatus') || undefined,
  };
};

export default function AdminOrdersPage() {
  const locale = useLocale();
  const token = useAuthStore((state) => state.token);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [filters] = useState<OrderFilters>(getInitialFilters);

  const fetchOrders = useCallback(() => {
    setIsLoading(true);
    operationsApi
      .getAllOrders(filters, token || undefined)
      .then((res) => setOrders(res.data || []))
      .catch(() => setOrders([]))
      .finally(() => setIsLoading(false));
  }, [filters, token]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleViewDetails = async (id: string) => {
    setIsDetailLoading(true);
    try {
      const order = await operationsApi.getOrderById(id, token || undefined);
      setSelectedOrder(order);
    } catch (error) {
      swal.error('Gagal Memuat Rincian', error instanceof Error ? error.message : 'Terjadi kesalahan.');
    } finally {
      setIsDetailLoading(false);
    }
  };

  const handleUpdateStatus = (id: string, newStatus: string) => {
    operationsApi
      .updateOrderStatus(id, newStatus, token || undefined)
      .then(() => {
        swal.toast(`Status pesanan diperbarui ke ${newStatus}`, 'success');
        fetchOrders();
      })
      .catch((err) => {
        swal.error('Gagal memperbarui status', err.message || 'Terjadi kesalahan.');
      });
  };

  const handleUpdatePayment = (id: string, newPaymentStatus: string) => {
    operationsApi
      .updatePaymentStatus(id, newPaymentStatus, token || undefined)
      .then(() => {
        swal.toast(`Status pembayaran diperbarui ke ${newPaymentStatus}`, 'success');
        fetchOrders();
      })
      .catch((err) => {
        swal.error('Gagal memperbarui pembayaran', err.message || 'Terjadi kesalahan.');
      });
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Manajemen Pesanan</h1>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
            Konfirmasi pembayaran & pembaruan status pengiriman pesanan pelanggan
          </p>
        </div>
      </div>

      <div className={styles.card}>
        {isLoading ? (
          <p>Memuat daftar pesanan...</p>
        ) : orders.length === 0 ? (
          <p>Belum ada pesanan terdaftar di sistem.</p>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>No. Order</th>
                <th>Pelanggan</th>
                <th>Total</th>
                <th>Pembayaran</th>
                <th>Status Pesanan</th>
                <th>Tanggal</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td>
                    <strong style={{ color: 'var(--color-primary-dark)' }}>{order.orderNumber}</strong>
                  </td>
                  <td>
                    <div>{order.user?.name || order.shippingAddress?.fullName || 'Guest'}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
                      {order.user?.email || order.shippingAddress?.email}
                    </div>
                  </td>
                  <td>
                    <strong>{formatCurrency(order.totalAmount)}</strong>
                  </td>
                  <td>
                    <select
                      className={styles.select}
                      value={order.paymentStatus}
                      onChange={(e) => handleUpdatePayment(order.id, e.target.value)}
                    >
                      <option value="UNPAID">UNPAID (Belum Bayar)</option>
                      <option value="AWAITING_CONFIRMATION">AWAITING (Perlu Dikonfirmasi)</option>
                      <option value="PAID">PAID (Lunas)</option>
                      <option value="REFUNDED">REFUNDED (Dikembalikan)</option>
                    </select>
                  </td>
                  <td>
                    <select
                      className={styles.select}
                      value={order.status}
                      onChange={(e) => handleUpdateStatus(order.id, e.target.value)}
                    >
                      <option value="PENDING">PENDING</option>
                      <option value="CONFIRMED">CONFIRMED</option>
                      <option value="PROCESSING">PROCESSING</option>
                      <option value="SHIPPED">SHIPPED (Dikirim)</option>
                      <option value="DELIVERED">DELIVERED (Selesai)</option>
                      <option value="CANCELLED">CANCELLED (Dibatalkan)</option>
                    </select>
                  </td>
                  <td>{formatDate(order.createdAt, locale)}</td>
                  <td>
                    <button
                      type="button"
                      className={styles.detailButton}
                      onClick={() => handleViewDetails(order.id)}
                      disabled={isDetailLoading}
                    >
                      Rincian
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {selectedOrder && (
        <div className={styles.modalBackdrop} role="presentation" onClick={() => setSelectedOrder(null)}>
          <section
            className={styles.detailModal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-detail-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <div>
                <p className={styles.eyebrow}>Rincian Pesanan</p>
                <h2 id="order-detail-title" className={styles.modalTitle}>{selectedOrder.orderNumber}</h2>
              </div>
              <button
                type="button"
                className={styles.closeButton}
                onClick={() => setSelectedOrder(null)}
                aria-label="Tutup rincian pesanan"
                title="Tutup"
              >
                <X size={20} />
              </button>
            </div>

            <div className={styles.detailGrid}>
              <section className={styles.detailSection}>
                <h3>Data Pembeli</h3>
                <dl className={styles.detailList}>
                  <div><dt>Nama</dt><dd>{selectedOrder.user?.name || selectedOrder.shippingAddress?.fullName || '-'}</dd></div>
                  <div><dt>Email</dt><dd>{selectedOrder.user?.email || selectedOrder.shippingAddress?.email || '-'}</dd></div>
                  <div><dt>Telepon</dt><dd>{selectedOrder.user?.phone || selectedOrder.shippingAddress?.phone || '-'}</dd></div>
                </dl>
              </section>

              <section className={styles.detailSection}>
                <h3>Alamat Pengiriman</h3>
                <address className={styles.address}>
                  {selectedOrder.shippingAddress?.fullName || '-'}<br />
                  {selectedOrder.shippingAddress?.street || '-'}<br />
                  {selectedOrder.shippingAddress?.city || '-'}, {selectedOrder.shippingAddress?.province || '-'} {selectedOrder.shippingAddress?.zipCode || ''}<br />
                  {selectedOrder.shippingAddress?.phone || '-'}
                </address>
              </section>
            </div>

            <section className={styles.detailSection}>
              <h3>Produk</h3>
              <div className={styles.itemList}>
                {(selectedOrder.items || []).map((item) => (
                  <div className={styles.itemRow} key={item.id}>
                    <div>
                      <strong>{item.productName}</strong>
                      <span>{item.quantity} x {formatCurrency(item.unitPrice)}</span>
                    </div>
                    <strong>{formatCurrency(item.subtotal)}</strong>
                  </div>
                ))}
              </div>
              <div className={styles.totalRow}>
                <span>Total Pesanan</span>
                <strong>{formatCurrency(selectedOrder.totalAmount)}</strong>
              </div>
            </section>

            <div className={styles.detailGrid}>
              <section className={styles.detailSection}>
                <h3>Status & Catatan</h3>
                <dl className={styles.detailList}>
                  <div><dt>Status pesanan</dt><dd>{selectedOrder.status}</dd></div>
                  <div><dt>Status pembayaran</dt><dd>{selectedOrder.paymentStatus}</dd></div>
                  <div><dt>Catatan</dt><dd>{selectedOrder.notes || '-'}</dd></div>
                </dl>
              </section>

              <section className={styles.detailSection}>
                <h3>Bukti Pembayaran</h3>
                {selectedOrder.paymentProof ? (
                  <a className={styles.proofLink} href={selectedOrder.paymentProof} target="_blank" rel="noreferrer">
                    <img className={styles.proofImage} src={selectedOrder.paymentProof} alt="Bukti pembayaran" />
                    <span>Lihat ukuran penuh <ExternalLink size={14} /></span>
                  </a>
                ) : (
                  <p className={styles.emptyProof}>Belum ada bukti pembayaran.</p>
                )}
              </section>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
