import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { profileService } from '@/services/profile.services';
import type {
  UpdateProfileDto,
  CreateAddressDto,
  UpdateAddressDto,
  ProfileResponse,
  ProfileAddress,
} from '@/types/api.types';

export const useProfile = (enabled = true) => {
  return useQuery({
    queryKey: ['profile'],
    queryFn: () => profileService.getProfile(),
    staleTime: 60 * 1000,
    enabled,
  });
};

export const useUpdateProfile = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: UpdateProfileDto) => profileService.updateProfile(data),
    onSuccess: (updatedProfile: ProfileResponse) => {
      queryClient.setQueryData(['profile'], updatedProfile);
      void queryClient.invalidateQueries({ queryKey: ['auth', 'session'] });
    },
  });
};

export const useCreateAddress = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateAddressDto) => profileService.createAddress(data),
    onSuccess: (newAddress: ProfileAddress) => {
      queryClient.setQueryData<ProfileResponse | undefined>(['profile'], (old) => {
        if (!old) return old;
        return { ...old, addresses: [...old.addresses, newAddress] };
      });
    },
  });
};

export const useUpdateAddress = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateAddressDto }) =>
      profileService.updateAddress(id, data),
    onSuccess: (updatedAddress: ProfileAddress) => {
      queryClient.setQueryData<ProfileResponse | undefined>(['profile'], (old) => {
        if (!old) return old;
        return {
          ...old,
          addresses: old.addresses.map(a => a.id === updatedAddress.id ? updatedAddress : a),
        };
      });
    },
  });
};

export const useDeleteAddress = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => profileService.deleteAddress(id),
    onSuccess: (_, id) => {
      queryClient.setQueryData<ProfileResponse | undefined>(['profile'], (old) => {
        if (!old) return old;
        return { ...old, addresses: old.addresses.filter(a => a.id !== id) };
      });
    },
  });
};

export const useOrderHistory = (page: number, pageSize: number, enabled = true) => {
  return useQuery({
    queryKey: ['profile', 'orders', page, pageSize],
    queryFn: () => profileService.getOrderHistory(page, pageSize),
    staleTime: 30 * 1000,
    enabled,
  });
};
