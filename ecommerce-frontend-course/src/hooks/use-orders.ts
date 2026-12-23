import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { orderService } from '@/services/order.services';
import type {
  CreateOrderDto,
  Order,
  OrderDetailedResponse,
  UpdateOrderDto,
  UpdateOrderItemDto,
} from '@/types/api.types';

export const useOrderDetailed = (id: number | string | null) => {
  const numId = id !== null ? parseInt(String(id), 10) : null;
  return useQuery<OrderDetailedResponse>({
    queryKey: ['order', 'detailed', numId],
    queryFn: () => orderService.getOrderDetailed(numId!),
    enabled: numId !== null && Number.isFinite(numId),
    staleTime: 30 * 1000,
    retry: 1,
  });
};

export const useOrders = () => {
  return useQuery<Order[]>({
    queryKey: ['orders'],
    queryFn: () => orderService.getOrders(),
    staleTime: 30 * 1000,
  });
};

export const useCart = () => {
  return useQuery<Order | null>({
    queryKey: ['cart'],
    queryFn: () => orderService.getCart(),
    staleTime: 10 * 1000,
    retry: false,
  });
};

export const useOrder = (id: number | null) => {
  return useQuery<Order>({
    queryKey: ['order', id],
    queryFn: () => orderService.getOrderById(id!),
    enabled: !!id,
    staleTime: 30 * 1000,
  });
};

export const useCreateOrder = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateOrderDto) => orderService.createOrder(data),
    onSuccess: (newOrder) => {
      queryClient.setQueryData(['cart'], newOrder);
    },
  });
};

export const useUpdateOrder = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateOrderDto }) =>
      orderService.updateOrder(id, data),
    onSuccess: (updatedOrder, variables) => {
      queryClient.setQueryData(['cart'], updatedOrder);
      queryClient.setQueryData(['order', variables.id], updatedOrder);
    },
  });
};

export const useAddOrderItem = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      orderId,
      data,
    }: {
      orderId: number;
      data: { productId: number; variantId?: number; quantity: number };
    }) => orderService.addOrderItem(orderId, data),
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({ queryKey: ['cart'] });
      void queryClient.invalidateQueries({ queryKey: ['order', variables.orderId] });
    },
  });
};

export const useUpdateOrderItem = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      orderId,
      itemId,
      data,
    }: {
      orderId: number;
      itemId: number;
      data: UpdateOrderItemDto;
    }) => orderService.updateOrderItem(orderId, itemId, data),
    onSuccess: (updatedItem, variables) => {
      queryClient.setQueryData<Order | null>(['cart'], (old) => {
        if (!old) return old;
        const items = old.orderItems ?? old.items ?? [];
        const newItems = items.map(i => i.id === variables.itemId ? { ...i, ...updatedItem } : i);
        return old.orderItems
          ? { ...old, orderItems: newItems }
          : { ...old, items: newItems };
      });
    },
  });
};

export const useDeleteOrderItem = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ orderId, itemId }: { orderId: number; itemId: number }) =>
      orderService.deleteOrderItem(orderId, itemId),
    onSuccess: (_, variables) => {
      queryClient.setQueryData<Order | null>(['cart'], (old) => {
        if (!old) return old;
        const items = old.orderItems ?? old.items ?? [];
        const newItems = items.filter(i => i.id !== variables.itemId);
        return old.orderItems
          ? { ...old, orderItems: newItems }
          : { ...old, items: newItems };
      });
    },
  });
};

export const useCancelOrder = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (orderId: number) => orderService.cancelOrder(orderId),
    onSuccess: (_result, orderId) => {
      queryClient.invalidateQueries({ queryKey: ['order', orderId] });
      queryClient.invalidateQueries({ queryKey: ['order', 'detailed', orderId] });
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });
};

export const useApplyCoupon = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ orderId, code }: { orderId: number; code: string }) =>
      orderService.applyCoupon(orderId, code),
    onSuccess: (updatedOrder) => {
      queryClient.setQueryData(['cart'], updatedOrder);
    },
  });
};

export const useRemoveCoupon = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (orderId: number) => orderService.removeCoupon(orderId),
    onSuccess: (updatedOrder) => {
      queryClient.setQueryData(['cart'], updatedOrder);
    },
  });
};
