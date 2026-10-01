import { api } from '@cheerfully/shared/lib/api';
import { DashboardStats, AdminUser, CreateAdminUserPayload } from '../types';

export const adminApi = {
  getStats: async (token?: string): Promise<DashboardStats> => {
    const res = await api.get<DashboardStats>('/admin/dashboard', token ? { token } : undefined);
    return res.data;
  },

  // Users
  createUser: async (payload: CreateAdminUserPayload, token?: string) => {
    const res = await api.post<AdminUser>('/users', payload, token ? { token } : undefined);
    return res.data;
  },

  getAllUsers: async (params?: { page?: number; limit?: number; role?: string; search?: string }, token?: string) => {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.append('page', String(params.page));
    if (params?.limit) searchParams.append('limit', String(params.limit));
    if (params?.role) searchParams.append('role', params.role);
    if (params?.search) searchParams.append('search', params.search);

    const queryString = searchParams.toString();
    const endpoint = `/users${queryString ? `?${queryString}` : ''}`;
    const res = await api.get<AdminUser[]>(endpoint, token ? { token } : undefined);
    return res;
  },

  updateUserRole: async (id: string, role: AdminUser['role'], token?: string) => {
    const res = await api.put(`/users/${id}/role`, { role }, token ? { token } : undefined);
    return res.data;
  },

  updateUserStatus: async (id: string, isActive: boolean, token?: string) => {
    const res = await api.put(`/users/${id}/status`, { isActive }, token ? { token } : undefined);
    return res.data;
  },

};
