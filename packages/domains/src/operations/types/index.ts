export interface AdminProductPayload {
  slug: string;
  nameId: string;
  nameEn: string;
  descriptionId: string;
  descriptionEn: string;
  price: number;
  comparePrice?: number;
  stock: number;
  sku?: string;
  categoryId: string;
  images: string[];
  isActive?: boolean;
  isFeatured?: boolean;
  weight?: number;
}

export interface AdminOrder {
  id: string;
  orderNumber: string;
  totalAmount: number | string;
  paymentStatus: string;
  status: string;
  createdAt: string;
  paymentProof?: string | null;
  notes?: string | null;
  user?: {
    name?: string | null;
    email?: string | null;
    phone?: string | null;
  } | null;
  shippingAddress?: {
    fullName?: string | null;
    email?: string | null;
    phone?: string | null;
    street?: string | null;
    city?: string | null;
    province?: string | null;
    zipCode?: string | null;
  } | null;
  items?: AdminOrderItem[];
}

export interface AdminOrderItem {
  id: string;
  productName: string;
  productImage?: string | null;
  quantity: number;
  unitPrice: number | string;
  subtotal: number | string;
}
