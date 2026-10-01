import axiosInstance from '@/lib/api/axios';
import type {
  ProfileResponse,
  UpdateProfileDto,
  CreateAddressDto,
  UpdateAddressDto,
  ProfileAddress,
  OrderHistoryPage,
} from '@/types/api.types';

export const profileService = {
  getProfile: async (): Promise<ProfileResponse> => {
    return await axiosInstance.get('/profile');
  },

  updateProfile: async (data: UpdateProfileDto): Promise<ProfileResponse> => {
    return await axiosInstance.patch('/profile', data);
  },

  createAddress: async (data: CreateAddressDto): Promise<ProfileAddress> => {
    return await axiosInstance.post('/profile/addresses', data);
  },

  updateAddress: async (
    id: number,
    data: UpdateAddressDto
  ): Promise<ProfileAddress> => {
    return await axiosInstance.patch(`/profile/addresses/${id}`, data);
  },

  deleteAddress: async (id: number): Promise<{ success: boolean }> => {
    return await axiosInstance.delete(`/profile/addresses/${id}`);
  },

  getOrderHistory: async (
    pageNumber = 1,
    pageSize = 10
  ): Promise<OrderHistoryPage> => {
    return await axiosInstance.get('/profile/orders', {
      params: { pageNumber, pageSize },
    });
  },
};
