import axiosInstance from '@/lib/api/axios';
import type {
  CreateReviewDto,
  UpdateReviewDto,
  ReviewPaginatedResponse,
  ProductReview,
} from '@/types/api.types';

export interface ReviewQueryParams {
  page?: number;
  limit?: number;
  rating?: number;
}

export const reviewService = {
  /**
   * GET /products/:id/reviews — Lấy danh sách review (public)
   */
  getReviews: async (
    productId: number,
    params?: ReviewQueryParams,
  ): Promise<ReviewPaginatedResponse> => {
    return axiosInstance.get<ReviewPaginatedResponse>(
      `/products/${productId}/reviews`,
      { params },
    );
  },

  /**
   * POST /products/:id/reviews — Tạo review (cần đăng nhập + đã mua)
   */
  createReview: async (
    productId: number,
    data: CreateReviewDto,
  ): Promise<ProductReview> => {
    return axiosInstance.post<ProductReview>(
      `/products/${productId}/reviews`,
      data,
    );
  },

  /**
   * PATCH /products/:productId/reviews/:reviewId — Cập nhật review
   */
  updateReview: async (
    productId: number,
    reviewId: number,
    data: UpdateReviewDto,
  ): Promise<ProductReview> => {
    return axiosInstance.patch<ProductReview>(
      `/products/${productId}/reviews/${reviewId}`,
      data,
    );
  },

  /**
   * DELETE /products/:productId/reviews/:reviewId — Xoá review
   */
  deleteReview: async (
    productId: number,
    reviewId: number,
  ): Promise<{ success: boolean }> => {
    return axiosInstance.delete<{ success: boolean }>(
      `/products/${productId}/reviews/${reviewId}`,
    );
  },
};
