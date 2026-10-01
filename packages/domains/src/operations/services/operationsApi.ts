import { api } from '@cheerfully/shared/lib/api';
import { AdminOrder, AdminProductPayload } from '../types';

export const operationsApi = {
  createProduct: async (payload: AdminProductPayload, token?: string) => {
    const res = await api.post('/products', payload, token ? { token } : undefined);
    return res.data;
  },

  updateProduct: async (id: string, payload: Partial<AdminProductPayload>, token?: string) => {
    const res = await api.put(`/products/${id}`, payload, token ? { token } : undefined);
    return res.data;
  },

  deleteProduct: async (id: string, token?: string) => {
    const res = await api.delete(`/products/${id}`, token ? { token } : undefined);
    return res.data;
  },

  uploadFile: async (payload: FormData, token?: string): Promise<{ url: string }> => {
    const res = await api.post<{ url: string }>('/admin/upload', payload, token ? { token } : undefined);
    return res.data;
  },

  getAllOrders: async (params?: { page?: number; status?: string; paymentStatus?: string }, token?: string) => {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.append('page', String(params.page));
    if (params?.status) searchParams.append('status', params.status);
    if (params?.paymentStatus) searchParams.append('paymentStatus', params.paymentStatus);

    const queryString = searchParams.toString();
    const endpoint = `/orders/admin/all${queryString ? `?${queryString}` : ''}`;
    return api.get<AdminOrder[]>(endpoint, token ? { token } : undefined);
  },

  getOrderById: async (id: string, token?: string) => {
    const res = await api.get<AdminOrder>(`/orders/${id}`, token ? { token } : undefined);
    return res.data;
  },

  updateOrderStatus: async (id: string, status: string, token?: string) => {
    const res = await api.put(`/orders/${id}/status`, { status }, token ? { token } : undefined);
    return res.data;
  },

  updatePaymentStatus: async (id: string, paymentStatus: string, token?: string) => {
    const res = await api.put(`/orders/${id}/payment`, { paymentStatus }, token ? { token } : undefined);
    return res.data;
  },
};
