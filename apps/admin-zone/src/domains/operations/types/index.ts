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
