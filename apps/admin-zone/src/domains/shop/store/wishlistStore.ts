import { create } from 'zustand';
import { Product } from '../types';
import { WishlistItem } from '../services/wishlistApi';

interface WishlistState {
  items: WishlistItem[];
  setItems: (items: WishlistItem[]) => void;
  addItem: (item: WishlistItem) => void;
  removeItem: (productId: string) => void;
  clear: () => void;
  hasProduct: (productId: string) => boolean;
  getProducts: () => Product[];
}

export const useWishlistStore = create<WishlistState>((set, get) => ({
  items: [],
  setItems: (items) => set({ items }),
  addItem: (item) => {
    if (!get().hasProduct(item.productId)) set({ items: [...get().items, item] });
  },
  removeItem: (productId) => set({ items: get().items.filter((item) => item.productId !== productId) }),
  clear: () => set({ items: [] }),
  hasProduct: (productId) => get().items.some((item) => item.productId === productId),
  getProducts: () => get().items.map((item) => item.product),
}));
