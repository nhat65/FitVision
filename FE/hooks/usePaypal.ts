import { useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchApi } from '@/lib/api';

export interface CreatePaypalOrderInput {
  amount?: number;
  currency?: string;
  paymentType?: string;
  courseId?: string;
  endDate?: string;
}

export interface PaypalOrderResult {
  status?: boolean;
  message?: string;
  approveUrl?: string;
  approvalUrl?: string;
  href?: string;
  links?: { rel: string; href: string }[];
}

/** Bắt đầu dùng thử AI Monitoring 7 ngày (không qua PayPal redirect). */
export function useStartAiTrial() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () =>
      fetchApi<{ status: boolean; message: string; isTrial?: boolean }>(
        '/billing/paypal/trial',
        { method: 'POST' },
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subscription'] });
    },
  });
}

/** Tạo order PayPal cho gói AI Monitoring (trả về approveUrl để redirect). */
export function useCreatePaypalOrder() {
  return useMutation({
    mutationFn: (input: CreatePaypalOrderInput) =>
      fetchApi<PaypalOrderResult>('/billing/paypal/orders', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
  });
}
