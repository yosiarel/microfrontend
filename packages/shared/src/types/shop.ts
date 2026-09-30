/**
 * Shop data contracts shared across zones.
 *
 * These mirror the backend payloads and are consumed both by the shared client
 * state (cart, wishlist) and by the shop domain. They live here so there is a
 * single definition: `apps/<zone>/src/domains/shop/types` re-exports them.
 */

export interface Category {
  id: string;
  slug: string;
  nameId: string;
  nameEn: string;
  descriptionId?: string | null;
  descriptionEn?: string | null;
  image?: string | null;
  _count?: {
    products: number;
  };
}

export interface Product {
  id: string;
  slug: string;
  nameId: string;
  nameEn: string;
  descriptionId: string;
  descriptionEn: string;
  price: number | string;
  comparePrice?: number | string | null;
  stock: number;
  sku?: string | null;
  images: string[];
  category: {
    id: string;
    slug: string;
    nameId: string;
    nameEn: string;
  };
  isActive: boolean;
  isFeatured: boolean;
  weight?: number | string | null;
  reviews?: Array<{
    id: string;
    rating: number;
    comment?: string | null;
    user: {
      name: string;
      avatar?: string | null;
    };
    createdAt: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface ProductFilterParams {
  category?: string;
  search?: string;
  minPrice?: number | string;
  maxPrice?: number | string;
  sort?: 'newest' | 'price_asc' | 'price_desc' | string;
  page?: number;
  limit?: number;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ProductListResponse {
  data: Product[];
  pagination: Pagination;
}

export interface WishlistItem {
  id: string;
  productId: string;
  product: Product;
  createdAt: string;
}
