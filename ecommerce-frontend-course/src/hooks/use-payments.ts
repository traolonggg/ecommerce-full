import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryOptions,
} from '@tanstack/react-query';
import { paymentService } from '@/services/payment.services';
import type { CreatePaymentDto, Payment, PaymentStatusResponse } from '@/types/api.types';

type UsePaymentStatusOptions = Omit<UseQueryOptions<PaymentStatusResponse>, 'queryKey' | 'queryFn'>;

export const useCreatePayment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreatePaymentDto): Promise<Payment> =>
      paymentService.createPayment(data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
  });
};

export const usePaymentStatus = (paymentId: number | null, options?: UsePaymentStatusOptions) => {
  const enabled = Boolean(paymentId) && (options?.enabled ?? true);
  return useQuery<PaymentStatusResponse>({
    queryKey: ['payment-status', paymentId],
    queryFn: () => paymentService.getPaymentStatus(paymentId!),
    ...(options ?? {}),
    enabled,
  });
};
