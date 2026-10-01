import axiosInstance from '@/lib/api/axios';

export interface CouponFeatured {
  id: number;
  code: string;
  description: string | null;
  discountType: string;
  discountValue: number;
  minOrderAmount: number;
  maxDiscountAmount: number | null;
  validFrom: string;
  validUntil: string;
}

export interface ValidateCouponResponse {
  valid: boolean;
  message?: string;
  discountAmount?: number;
  coupon?: {
    id: number;
    code: string;
    description: string | null;
    discountType: string;
    discountValue: number;
    minOrderAmount: number;
  };
}

export const couponService = {
  getFeatured: async (limit = 8): Promise<CouponFeatured[]> => {
    const response: CouponFeatured[] = await axiosInstance.get(
      `/coupons/featured?limit=${limit}`
    );
    return Array.isArray(response) ? response : [];
  },

  validate: async (
    code: string,
    subtotal?: number
  ): Promise<ValidateCouponResponse> => {
    return axiosInstance.post('/coupons/validate', {
      code,
      ...(subtotal != null ? { subtotal } : {}),
    });
  },
};
