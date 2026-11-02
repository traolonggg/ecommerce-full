'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { wishlistService } from '@/services/wishlist.services';
import { useAuthSession } from '@/hooks/use-auth';
import { toast } from 'sonner';
import type { WishlistItem } from '@/types/api.types';

export function useWishlist() {
  const queryClient = useQueryClient();
  const { data: session } = useAuthSession();
  const isAuthenticated = Boolean(session?.isAuthenticated);

  const { data: wishlist = [], isLoading } = useQuery<WishlistItem[]>({
    queryKey: ['wishlist'],
    queryFn: () => wishlistService.getWishlist(),
    enabled: isAuthenticated,
  });

  const addMutation = useMutation({
    mutationFn: (productId: number) => wishlistService.addToWishlist(productId),
    onSuccess: () => {
      toast.success('Đã thêm sản phẩm vào danh sách yêu thích');
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
    },
    onError: (err: any) => {
      toast.error(
        err?.response?.data?.message || 'Không thể thêm vào yêu thích',
      );
    },
  });

  const removeMutation = useMutation({
    mutationFn: (productId: number) =>
      wishlistService.removeFromWishlist(productId),
    onSuccess: () => {
      toast.success('Đã xoá khỏi danh sách yêu thích');
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
    },
    onError: (err: any) => {
      toast.error(
        err?.response?.data?.message || 'Không thể xoá khỏi yêu thích',
      );
    },
  });

  const isInWishlist = (productId: number): boolean => {
    return wishlist.some((item) => item.productId === productId);
  };

  const toggleWishlist = (productId: number) => {
    if (!isAuthenticated) {
      toast.error('Vui lòng đăng nhập để sử dụng tính năng yêu thích');
      return;
    }
    if (isInWishlist(productId)) {
      removeMutation.mutate(productId);
    } else {
      addMutation.mutate(productId);
    }
  };

  return {
    wishlist,
    isLoading,
    isInWishlist,
    toggleWishlist,
    addToWishlist: (id: number) => addMutation.mutate(id),
    removeFromWishlist: (id: number) => removeMutation.mutate(id),
    isToggling: addMutation.isPending || removeMutation.isPending,
  };
}

