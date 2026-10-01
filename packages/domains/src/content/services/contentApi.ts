import { api } from '@cheerfully/shared/lib/api';
import {
  AdminBlogPayload,
  AdminFAQ,
  AdminTestimonial,
  BlogFilterParams,
  BlogPost,
} from '../types';

interface BlogPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export const contentApi = {
  getPosts: async (params?: BlogFilterParams): Promise<{ data: BlogPost[]; pagination: BlogPagination }> => {
    const searchParams = new URLSearchParams();
    if (params?.category) searchParams.append('category', params.category);
    if (params?.search) searchParams.append('search', params.search);
    if (params?.page) searchParams.append('page', String(params.page));
    if (params?.limit) searchParams.append('limit', String(params.limit));

    const queryString = searchParams.toString();
    const endpoint = `/blog${queryString ? `?${queryString}` : ''}`;
    const res = await api.get<BlogPost[]>(endpoint);

    return {
      data: res.data || [],
      pagination: res.pagination || { page: 1, limit: 9, total: 0, totalPages: 1 },
    };
  },

  getPostBySlug: async (slug: string): Promise<BlogPost> => {
    const res = await api.get<BlogPost>(`/blog/${slug}`);
    return res.data;
  },

  getAllBlogPosts: async (params?: { page?: number; limit?: number }, token?: string) => {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.append('page', String(params.page));
    if (params?.limit) searchParams.append('limit', String(params.limit));

    const queryString = searchParams.toString();
    const endpoint = `/blog/admin/all${queryString ? `?${queryString}` : ''}`;
    return api.get<BlogPost[]>(endpoint, token ? { token } : undefined);
  },

  createBlogPost: async (payload: AdminBlogPayload | FormData, token?: string) => {
    const res = await api.post('/blog', payload, token ? { token } : undefined);
    return res.data;
  },

  updateBlogPost: async (id: string, payload: Partial<AdminBlogPayload>, token?: string) => {
    const res = await api.put(`/blog/${id}`, payload, token ? { token } : undefined);
    return res.data;
  },

  deleteBlogPost: async (id: string, token?: string) => {
    const res = await api.delete(`/blog/${id}`, token ? { token } : undefined);
    return res.data;
  },

  getAllTestimonials: async (token?: string) => {
    return api.get<AdminTestimonial[]>('/testimonials/admin/all', token ? { token } : undefined);
  },

  updateTestimonial: async (
    id: string,
    payload: Partial<Pick<AdminTestimonial, 'content' | 'rating' | 'isApproved'>>,
    token?: string,
  ) => {
    const res = await api.put(`/testimonials/${id}`, payload, token ? { token } : undefined);
    return res.data;
  },

  deleteTestimonial: async (id: string, token?: string) => {
    const res = await api.delete(`/testimonials/${id}`, token ? { token } : undefined);
    return res.data;
  },

  getAllFAQs: async (token?: string) => {
    return api.get<AdminFAQ[]>('/faq/admin/all', token ? { token } : undefined);
  },

  createFAQ: async (payload: Omit<AdminFAQ, 'id' | 'order' | 'createdAt'> & { order?: number }, token?: string) => {
    const res = await api.post('/faq', payload, token ? { token } : undefined);
    return res.data;
  },

  updateFAQ: async (id: string, payload: Partial<Omit<AdminFAQ, 'id' | 'createdAt'>>, token?: string) => {
    const res = await api.put(`/faq/${id}`, payload, token ? { token } : undefined);
    return res.data;
  },

  deleteFAQ: async (id: string, token?: string) => {
    const res = await api.delete(`/faq/${id}`, token ? { token } : undefined);
    return res.data;
  },

  reorderFAQs: async (items: Array<{ id: string; order: number }>, token?: string) => {
    const res = await api.put('/faq/reorder', { items }, token ? { token } : undefined);
    return res.data;
  },
};
