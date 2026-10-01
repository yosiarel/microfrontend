export interface DashboardStats {
  totalOrders: number;
  totalRevenue: number | string;
  totalProducts: number;
  totalUsers: number;
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    totalAmount: number | string;
    status: string;
    paymentStatus: string;
    createdAt: string;
    user: {
      name: string;
    };
  }>;
  lowStockProducts: Array<{
    id: string;
    nameId: string;
    stock: number;
    sku?: string | null;
  }>;
  orderStatusBreakdown: Record<string, number>;
  revenueTrend: Array<{
    date: string;
    orders: number;
    revenue: number;
  }>;
  topProducts: Array<{
    productId: string;
    name: string;
    units: number;
    revenue: number;
  }>;
  pendingActions: {
    pendingOrders: number;
    awaitingPayment: number;
    unreadMessages: number;
    lowStockProducts: number;
  };
  contentSummary: {
    draftBlogPosts: number;
    pendingTestimonials: number;
  };
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  avatar?: string | null;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  _count: {
    orders: number;
    reviews: number;
  };
}

export interface CreateAdminUserPayload {
  name: string;
  email: string;
  password: string;
  phone?: string;
  role: UserRole;
}

import type { UserRole } from '@cheerfully/shared/lib/rbac';

