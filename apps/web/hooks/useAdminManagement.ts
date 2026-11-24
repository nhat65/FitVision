import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchApi } from '@/lib/api';

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

export interface AdminEnrollmentItem {
  id: string;
  accountId: string;
  userId: string | null;
  planId: string;
  fullName: string | null;
  email: string;
  avatarUrl: string | null;
  planName: string;
  planImageUrl: string | null;
  planDifficulty: string | null;
  status: string;
  startDate: string;
  currentWeek: number;
  completedAt: string | null;
  notes: string | null;
  createdAt: string;
  completedSessions: number;
  totalSessions: number;
  sessionsPerWeek: number;
  totalWeeks: number;
  progressPercentage: number;
  lastSessionAt: string | null;
}

export interface AdminEnrollmentList {
  items: AdminEnrollmentItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  stats: {
    total: number;
    active: number;
    completed: number;
    paused: number;
    dropped: number;
  };
}

export interface AdminEnrollmentParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  planId?: string;
  sort?: string;
}

export interface AdminPaymentItem {
  id: string;
  accountId: string;
  email: string;
  fullName: string | null;
  paymentType: string;
  paymentMethod: string;
  status: string;
  amount: number;
  currency: string;
  description: string | null;
  paypalOrderId: string | null;
  paypalCaptureId: string | null;
  relatedId: string | null;
  metadata: Record<string, any> | null;
  createdAt: string;
}

export interface AdminPaymentSummary {
  count: number;
  completedAmount: number;
  pendingAmount: number;
  refundedAmount: number;
  currency: string;
}

export interface AdminPaymentList {
  items: AdminPaymentItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  summary: AdminPaymentSummary;
}

export interface AdminPaymentParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  type?: string;
  method?: string;
  from?: string;
  to?: string;
}

export interface AdminSubscriptionItem {
  id: string;
  accountId: string;
  userId: string | null;
  fullName: string | null;
  email: string;
  status: string;
  isActive: boolean;
  isExpired: boolean;
  startDate: string | null;
  endDate: string | null;
  remainingDays: number;
  paymentId: string | null;
  paymentAmount: number | null;
  paymentCurrency: string | null;
  paymentStatus: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminSubscriptionList {
  items: AdminSubscriptionItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  stats: {
    total: number;
    active: number;
    expired: number;
    cancelled: number;
    pending: number;
  };
}

export interface AdminSubscriptionParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
}

function toQuery(params: Record<string, string | number | undefined>) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') search.set(key, String(value));
  });
  const query = search.toString();
  return query ? `?${query}` : '';
}

/* -------------------------------------------------------------------------- */
/* Enrollments                                                                */
/* -------------------------------------------------------------------------- */

export function useAdminEnrollments(params: AdminEnrollmentParams = {}) {
  return useQuery<AdminEnrollmentList>({
    queryKey: ['admin', 'enrollments', params],
    queryFn: () =>
      fetchApi<AdminEnrollmentList>(
        `/admin/enrollments${toQuery({ ...params })}`,
      ),
    placeholderData: (previous) => previous,
  });
}

export function useCreateAdminEnrollment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { accountId: string; planId: string; notes?: string }) =>
      fetchApi<{ id: string }>('/admin/enrollments', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'enrollments'] });
      queryClient.invalidateQueries({ queryKey: ['admin'] });
    },
  });
}

export function useUpdateAdminEnrollment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      ...data
    }: {
      id: string;
      status?: string;
      currentWeek?: number;
      startDate?: string;
      notes?: string;
    }) =>
      fetchApi(`/admin/enrollments/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'enrollments'] });
      queryClient.invalidateQueries({ queryKey: ['admin'] });
    },
  });
}

export function useDeleteAdminEnrollment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      fetchApi(`/admin/enrollments/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'enrollments'] });
      queryClient.invalidateQueries({ queryKey: ['admin'] });
    },
  });
}

/* -------------------------------------------------------------------------- */
/* Payments & subscriptions                                                   */
/* -------------------------------------------------------------------------- */

export function useAdminPayments(params: AdminPaymentParams = {}) {
  return useQuery<AdminPaymentList>({
    queryKey: ['admin', 'payments', params],
    queryFn: () =>
      fetchApi<AdminPaymentList>(`/admin/payments${toQuery({ ...params })}`),
    placeholderData: (previous) => previous,
  });
}

export function useRefundPayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, note }: { id: string; note?: string }) =>
      fetchApi(`/admin/payments/${id}/refund`, {
        method: 'POST',
        body: JSON.stringify(note ? { note } : {}),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'payments'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'subscriptions'] });
      queryClient.invalidateQueries({ queryKey: ['admin'] });
    },
  });
}

export function useAdminSubscriptions(params: AdminSubscriptionParams = {}) {
  return useQuery<AdminSubscriptionList>({
    queryKey: ['admin', 'subscriptions', params],
    queryFn: () =>
      fetchApi<AdminSubscriptionList>(
        `/admin/subscriptions${toQuery({ ...params })}`,
      ),
    placeholderData: (previous) => previous,
  });
}

export function useUpdateAdminSubscription() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      ...data
    }: {
      id: string;
      status?: string;
      isActive?: boolean;
      endDate?: string;
      extendDays?: number;
    }) =>
      fetchApi(`/admin/subscriptions/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'subscriptions'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'payments'] });
      queryClient.invalidateQueries({ queryKey: ['admin'] });
    },
  });
}
