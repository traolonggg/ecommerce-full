import axiosInstance from '@/lib/api/axios';
import type { WishlistItem } from '@/types/api.types';

export const wishlistService = {
  /**
   * Lấy danh sách wishlist của user hiện tại
   */
  getWishlist: async (): Promise<WishlistItem[]> => {
    return axiosInstance.get<WishlistItem[]>('/wishlist');
  },

  /**
   * Kiểm tra sản phẩm có trong wishlist không
   */
  checkInWishlist: async (
    productId: number,
  ): Promise<{ isInWishlist: boolean }> => {
    return axiosInstance.get<{ isInWishlist: boolean }>(
      `/wishlist/check/${productId}`,
    );
  },

  /**
   * Thêm sản phẩm vào wishlist
   */
  addToWishlist: async (productId: number): Promise<WishlistItem> => {
    return axiosInstance.post<WishlistItem>(`/wishlist/${productId}`);
  },

  /**
   * Xoá sản phẩm khỏi wishlist
   */
  removeFromWishlist: async (
    productId: number,
  ): Promise<{ success: boolean }> => {
    return axiosInstance.delete<{ success: boolean }>(`/wishlist/${productId}`);
  },
};

