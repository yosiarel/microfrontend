export interface Address {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  street: string;
  city: string;
  province: string;
  zipCode: string;
  isDefault: boolean;
}

export interface CustomerOrderItem {
  id: string;
  quantity: number;
  unitPrice: number | string;
  product?: {
    nameId: string;
    nameEn: string;
    images: string[];
  } | null;
}

export interface CustomerOrder {
  id: string;
  orderNumber: string;
  totalAmount: number | string;
  status: string;
  paymentStatus: string;
  createdAt: string;
  items: CustomerOrderItem[];
}
