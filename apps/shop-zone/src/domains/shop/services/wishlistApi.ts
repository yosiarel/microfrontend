import { api } from '@cheerfully/shared/lib/api';
import { Product } from '../types';

export interface WishlistItem {
  id: string;
  productId: string;
  product: Product;
  createdAt: string;
}

export const wishlistApi = {
  getAll: async (token: string): Promise<WishlistItem[]> => {
    const res = await api.get<WishlistItem[]>('/wishlist', { token });
    return res.data || [];
  },

  add: async (token: string, productId: string): Promise<WishlistItem> => {
    const res = await api.post<WishlistItem>(`/wishlist/${productId}`, undefined, { token });
    return res.data;
  },

  remove: async (token: string, productId: string): Promise<void> => {
    await api.delete(`/wishlist/${productId}`, { token });
  },
};
