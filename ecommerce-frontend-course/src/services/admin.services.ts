import axiosInstance from '@/lib/api/axios';
import type { User, Product } from '@/types/api.types';

export interface DashboardSummary {
  totalOrders: number;
  totalRevenue: number;
  newUsers: number;
  newProducts: number;
}

export interface DayData {
  date: string;
  count?: number;
  revenue?: number;
  total?: number;
}

export interface OrderStatusBreakdown {
  status: string;
  count: number;
}

export interface TopProductItem {
  id: number;
  name: string;
  totalSold: number;
  totalRevenue: number;
  imageUrl?: string;
}

export interface AdminUserQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  role?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface AdminOrderQueryParams {
  pageNumber?: number;
  pageSize?: number;
  userId?: string;
  couponId?: number;
}

export interface CouponItem {
  id: number;
  code: string;
  description?: string;
  discountType: 'percentage' | 'fixed_amount';
  discountValue: number;
  minOrderAmount: number;
  maxDiscountAmount?: number | null;
  validFrom: string;
  validUntil: string;
  usageLimit?: number | null;
  usedCount?: number;
  isActive: boolean;
}

export const adminService = {
  // --- Dashboard ---
  getSummary: async (from?: string, to?: string): Promise<DashboardSummary> => {
    return axiosInstance.get<DashboardSummary>('/dashboard/summary', {
      params: { from, to },
    });
  },

  getOrdersByDay: async (from?: string, to?: string): Promise<DayData[]> => {
    return axiosInstance.get<DayData[]>('/dashboard/orders-by-day', {
      params: { from, to },
    });
  },

  getRevenueByDay: async (from?: string, to?: string): Promise<DayData[]> => {
    return axiosInstance.get<DayData[]>('/dashboard/revenue-by-day', {
      params: { from, to },
    });
  },

  getOrderStatusBreakdown: async (from?: string, to?: string): Promise<OrderStatusBreakdown[]> => {
    return axiosInstance.get<OrderStatusBreakdown[]>('/dashboard/order-status', {
      params: { from, to },
    });
  },

  getTopProducts: async (limit = 5): Promise<TopProductItem[]> => {
    return axiosInstance.get<TopProductItem[]>('/dashboard/top-products', {
      params: { limit },
    });
  },

  // --- Users ---
  getUsers: async (params?: AdminUserQueryParams): Promise<PaginatedResponse<User>> => {
    return axiosInstance.get<PaginatedResponse<User>>('/user', { params });
  },

  updateUserRole: async (id: string, role: string): Promise<User> => {
    return axiosInstance.patch<User>(`/user/${id}/role`, { role });
  },

  deleteUser: async (id: string): Promise<{ success: boolean }> => {
    return axiosInstance.delete<{ success: boolean }>(`/user/${id}`);
  },

  // --- Orders ---
  getOrders: async (params?: AdminOrderQueryParams): Promise<PaginatedResponse<any>> => {
    return axiosInstance.get<PaginatedResponse<any>>('/orders/page', { params });
  },

  getOrderDetail: async (id: number): Promise<any> => {
    return axiosInstance.get<any>(`/orders/${id}/detailed`);
  },

  updateOrderStatus: async (
    id: number,
    data: { status: string; paymentStatus?: string; adminNote?: string },
  ): Promise<any> => {
    return axiosInstance.patch<any>(`/orders/${id}/status`, data);
  },

  // --- Coupons ---
  getCoupons: async (params?: { pageNumber?: number; pageSize?: number }): Promise<PaginatedResponse<CouponItem>> => {
    return axiosInstance.get<PaginatedResponse<CouponItem>>('/coupons/page', { params });
  },

  createCoupon: async (data: Partial<CouponItem>): Promise<CouponItem> => {
    return axiosInstance.post<CouponItem>('/coupons', data);
  },

  updateCoupon: async (id: number, data: Partial<CouponItem>): Promise<CouponItem> => {
    return axiosInstance.put<CouponItem>(`/coupons/${id}`, data);
  },

  deleteCoupon: async (id: number): Promise<{ success: boolean }> => {
    return axiosInstance.delete<{ success: boolean }>(`/coupons/${id}`);
  },
};

