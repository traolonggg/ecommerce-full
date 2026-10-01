import axiosInstance from '@/lib/api/axios';
import type {
  CreatePaymentDto,
  Payment,
  PaymentStatusResponse,
} from '@/types/api.types';

export const paymentService = {
  createPayment: async (data: CreatePaymentDto): Promise<Payment> => {
    const response: Payment = await axiosInstance.post('/payments', data);
    return response;
  },
  getPaymentStatus: async (id: number): Promise<PaymentStatusResponse> => {
    const response: PaymentStatusResponse = await axiosInstance.get(
      `/payments/${id}/status`
    );
    return response;
  },
};

