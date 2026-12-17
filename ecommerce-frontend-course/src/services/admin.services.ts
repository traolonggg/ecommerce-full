import axiosInstance from '@/lib/api/axios';
import type { User, OrderDetailedResponse } from '@/types/api.types';

export interface DashboardSummary {
  totalOrders: number;
  totalRevenue: number;
  newUsers: number;
  newProducts: number;
}

interface DashboardSummaryResponse {
  orderCount: number;
  revenueTotal: number;
  newProductsInPeriod: number;
}

export interface DayData {
  date: string;
  count?: number;
  revenue?: number;
  total?: number;
}

interface DashboardSeriesResponse<T> {
  series: T[];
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

interface TopProductsResponse {
  items: Array<{
    productId: number;
    productName: string;
    quantity: number;
    revenue: number;
  }>;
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
    const response = await axiosInstance.get<DashboardSummaryResponse>(
      '/dashboard/summary',
      {
        params: { from, to },
      },
    );
    return {
      totalOrders: response.orderCount,
      totalRevenue: response.revenueTotal,
      newUsers: 0,
      newProducts: response.newProductsInPeriod,
    };
  },

  getOrdersByDay: async (from?: string, to?: string): Promise<DayData[]> => {
    const response = await axiosInstance.get<
      DashboardSeriesResponse<{ date: string; orders: number }>
    >('/dashboard/orders-by-day', {
      params: { from, to },
    });
    return response.series.map((item) => ({
      date: item.date,
      count: item.orders,
    }));
  },

  getRevenueByDay: async (from?: string, to?: string): Promise<DayData[]> => {
    const response = await axiosInstance.get<
      DashboardSeriesResponse<{ date: string; revenue: number }>
    >('/dashboard/revenue-by-day', {
      params: { from, to },
    });
    return response.series;
  },

  getOrderStatusBreakdown: async (
    from?: string,
    to?: string,
  ): Promise<OrderStatusBreakdown[]> => {
    const response = await axiosInstance.get<{
      breakdown: OrderStatusBreakdown[];
    }>('/dashboard/order-status', {
      params: { from, to },
    });
    return response.breakdown;
  },

  getTopProducts: async (limit = 5): Promise<TopProductItem[]> => {
    const response = await axiosInstance.get<TopProductsResponse>(
      '/dashboard/top-products',
      {
      params: { limit },
      },
    );
    return response.items.map((item) => ({
      id: item.productId,
      name: item.productName,
      totalSold: item.quantity,
      totalRevenue: item.revenue,
    }));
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

  getOrderDetail: async (id: number): Promise<OrderDetailedResponse> => {
    return axiosInstance.get<OrderDetailedResponse>(`/orders/${id}/detailed`);
  },

  updateOrderStatus: async (
    id: number,
    data: { status: string; paymentStatus?: string; adminNote?: string },
  ): Promise<any> => {
    return axiosInstance.patch<any>(`/orders/${id}/status`, data);
  },

  // --- Coupons ---
  getCoupons: async (params?: {
    pageNumber?: number;
    pageSize?: number;
    code?: string;
    isActive?: boolean;
  }): Promise<PaginatedResponse<CouponItem>> => {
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
