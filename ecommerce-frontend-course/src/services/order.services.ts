import axiosInstance from '@/lib/api/axios';
import type {
  CreateOrderDto,
  CreateOrderItemDto,
  Order,
  OrderItem,
  OrderDetailedResponse,
  UpdateOrderDto,
  UpdateOrderItemDto,
} from '@/types/api.types';

const PLACED_ORDER_KEY = 'ecommerce_placed_order_id';

export const orderService = {
  markOrderAsPlaced: (orderId: number): void => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(PLACED_ORDER_KEY, String(orderId));
    }
  },

  clearPlacedOrder: (): void => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(PLACED_ORDER_KEY);
    }
  },

  getOrders: async (): Promise<Order[]> => {
    const response = await axiosInstance.get<Order[] | { data?: Order[] }>('/orders');
    return Array.isArray(response) ? response : (response as { data?: Order[] }).data ?? [];
  },

  getCart: async (): Promise<Order | null> => {
    try {
      const response = await axiosInstance.get<Order>('/orders/cart');
      if (!response) return null;

      if (typeof window !== 'undefined') {
        const placedId = localStorage.getItem(PLACED_ORDER_KEY);
        if (placedId && response.id === parseInt(placedId, 10)) {
          return null;
        }
      }

      return response;
    } catch (error: unknown) {
      if ((error as { response?: { status?: number } })?.response?.status === 404) {
        return null;
      }
      throw error;
    }
  },

  getOrderById: async (id: number): Promise<Order> => {
    return axiosInstance.get<Order>(`/orders/${id}`);
  },

  getOrderDetailed: async (id: number): Promise<OrderDetailedResponse> => {
    return axiosInstance.get<OrderDetailedResponse>(`/orders/${id}/detailed`);
  },

  createOrder: async (data: CreateOrderDto): Promise<Order> => {
    return axiosInstance.post<Order>('/orders', data);
  },

  updateOrder: async (id: number, data: UpdateOrderDto): Promise<Order> => {
    return axiosInstance.put<Order>(`/orders/${id}`, data);
  },

  addOrderItem: async (
    orderId: number,
    data: CreateOrderItemDto
  ): Promise<OrderItem> => {
    return axiosInstance.post<OrderItem>(`/orders/${orderId}/items`, data);
  },

  updateOrderItem: async (
    orderId: number,
    itemId: number,
    data: UpdateOrderItemDto
  ): Promise<OrderItem> => {
    return axiosInstance.put<OrderItem>(`/orders/${orderId}/items/${itemId}`, data);
  },

  deleteOrderItem: async (orderId: number, itemId: number): Promise<void> => {
    await axiosInstance.delete(`/orders/${orderId}/items/${itemId}`);
  },

  applyCoupon: async (orderId: number, code: string): Promise<Order> => {
    return axiosInstance.post<Order>(`/orders/${orderId}/coupon`, { code });
  },

  removeCoupon: async (orderId: number): Promise<Order> => {
    return axiosInstance.delete<Order>(`/orders/${orderId}/coupon`);
  },

  claimGuestOrder: async (orderId: number): Promise<Order> => {
    return axiosInstance.post<Order>('/orders/claim-guest', { orderId });
  },

  cancelOrder: async (
    orderId: number,
  ): Promise<{ success: boolean; message: string }> => {
    return axiosInstance.post<{ success: boolean; message: string }>(
      `/orders/${orderId}/cancel`,
    );
  },
};
