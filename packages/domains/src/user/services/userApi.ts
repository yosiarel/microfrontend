import { api } from '@cheerfully/shared/lib/api';
import type { User } from '@cheerfully/shared/types/user';
import { Address, CustomerOrder } from '../types';

export const userApi = {
  getProfile: async (token: string): Promise<User> => {
    const res = await api.get<User>('/auth/me', { token });
    return res.data;
  },

  updateProfile: async (data: Pick<User, 'name' | 'phone'>, token: string): Promise<User> => {
    const res = await api.put<User>('/auth/me', data, { token });
    return res.data;
  },

  getOrders: async (token: string): Promise<CustomerOrder[]> => {
    const res = await api.get<CustomerOrder[]>('/orders', { token });
    return res.data || [];
  },

  getAddresses: async (token: string): Promise<Address[]> => {
    const res = await api.get<Address[]>('/addresses', { token });
    return res.data || [];
  },

  createAddress: async (data: Omit<Address, 'id'>, token: string): Promise<Address> => {
    const res = await api.post<Address>('/addresses', data, { token });
    return res.data;
  },

  updateAddress: async (id: string, data: Partial<Omit<Address, 'id'>>, token: string): Promise<Address> => {
    const res = await api.put<Address>(`/addresses/${id}`, data, { token });
    return res.data;
  },

  deleteAddress: async (id: string, token: string): Promise<void> => {
    await api.delete(`/addresses/${id}`, { token });
  },
};
