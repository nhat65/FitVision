import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchApi } from '@/lib/api';

export interface AiPlanItem {
  id: string;
  code: string;
  nameVi: string;
  nameEn: string;
  pricePerMonth: number;
  totalPrice: number;
  durationMonths: number;
  badgeVi: string | null;
  badgeEn: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface UpdateAiPlanInput {
  id: string;
  nameVi?: string;
  nameEn?: string;
  pricePerMonth?: number;
  totalPrice?: number;
  durationMonths?: number;
  badgeVi?: string;
  badgeEn?: string;
  isActive?: boolean;
  sortOrder?: number;
}

/** Gói AI đang bật, dùng cho paywall khách hàng. */
export function useAiPlans() {
  return useQuery<AiPlanItem[]>({
    queryKey: ['ai-plans'],
    queryFn: () => fetchApi<AiPlanItem[]>('/ai-plans'),
    staleTime: 60_000,
  });
}

/** Toàn bộ gói AI, kể cả đang tắt, dùng cho trang admin. */
export function useAdminAiPlans() {
  return useQuery<AiPlanItem[]>({
    queryKey: ['admin-ai-plans'],
    queryFn: () => fetchApi<AiPlanItem[]>('/admin/ai-plans'),
  });
}

export function useUpdateAiPlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, ...data }: UpdateAiPlanInput) =>
      fetchApi<AiPlanItem>(`/admin/ai-plans/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-plans'] });
      queryClient.invalidateQueries({ queryKey: ['admin-ai-plans'] });
    },
  });
}
