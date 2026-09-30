import { api } from '@cheerfully/shared/lib/api';
import { SupportMessage, SupportMessageStatus } from '../types';

export const supportApi = {
  getMessages: async (params?: { page?: number; status?: SupportMessageStatus }, token?: string) => {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.append('page', String(params.page));
    if (params?.status) searchParams.append('status', params.status);

    const queryString = searchParams.toString();
    const endpoint = `/contact/admin/all${queryString ? `?${queryString}` : ''}`;
    return api.get<SupportMessage[]>(endpoint, token ? { token } : undefined);
  },

  updateMessageStatus: async (id: string, status: SupportMessageStatus, token?: string) => {
    const res = await api.put(`/contact/admin/${id}/status`, { status }, token ? { token } : undefined);
    return res.data;
  },

  replyToMessage: async (id: string, reply: string, token?: string) => {
    const res = await api.put(`/contact/admin/${id}/reply`, { reply }, token ? { token } : undefined);
    return res.data;
  },
};
