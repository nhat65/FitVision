import { useQuery } from '@tanstack/react-query';
import { fetchApi } from '@/lib/api';

export interface SubscriptionValidity {
  isValid: boolean;
}

/**
 * Kiểm tra quyền dùng AI Monitoring của account hiện tại.
 * BE trả về { status, message, data: { isValid } }, fetchApi đã unwrap `data`.
 */
export function useSubscriptionValidity(enabled = true) {
  return useQuery<SubscriptionValidity>({
    queryKey: ['subscription', 'validity'],
    queryFn: () =>
      fetchApi<SubscriptionValidity>('/billing/subscription/validity'),
    enabled,
    staleTime: 30_000,
  });
}
