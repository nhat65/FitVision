import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchApi } from '@/lib/api';

export interface HomepageExpertItem {
  id: string;
  nameVi: string;
  nameEn?: string | null;
  roleVi: string;
  roleEn?: string | null;
  credentialVi?: string | null;
  credentialEn?: string | null;
  bioVi?: string | null;
  bioEn?: string | null;
  photoUrl?: string | null;
  photoPublicId?: string | null;
  sortOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface HomepageContent {
  experts: HomepageExpertItem[];
  featuredProgramIds: string[];
}

export interface UpsertHomepageExpertInput {
  nameVi: string;
  nameEn?: string;
  roleVi: string;
  roleEn?: string;
  credentialVi?: string;
  credentialEn?: string;
  bioVi?: string;
  bioEn?: string;
  photoUrl?: string | null;
  photoPublicId?: string | null;
}

const HOMEPAGE_KEY = ['homepage'] as const;

export function useHomepageContent() {
  return useQuery<HomepageContent>({
    queryKey: HOMEPAGE_KEY,
    queryFn: () => fetchApi<HomepageContent>('/homepage'),
    staleTime: 30_000,
  });
}

export function useCreateHomepageExpert() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpsertHomepageExpertInput) =>
      fetchApi<HomepageExpertItem>('/homepage/experts', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: HOMEPAGE_KEY });
    },
  });
}

export function useUpdateHomepageExpert() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...payload
    }: UpsertHomepageExpertInput & { id: string }) =>
      fetchApi<HomepageExpertItem>(`/homepage/experts/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: HOMEPAGE_KEY });
    },
  });
}

export function useDeleteHomepageExpert() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      fetchApi<null>(`/homepage/experts/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: HOMEPAGE_KEY });
    },
  });
}

export function useReorderHomepageExperts() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[]) =>
      fetchApi<HomepageContent>('/homepage/experts/reorder', {
        method: 'PUT',
        body: JSON.stringify({ ids }),
      }),
    onSuccess: (data) => {
      if (data) {
        queryClient.setQueryData(HOMEPAGE_KEY, data);
      } else {
        queryClient.invalidateQueries({ queryKey: HOMEPAGE_KEY });
      }
    },
  });
}

export function useUpdateFeaturedPrograms() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (programIds: string[]) =>
      fetchApi<HomepageContent>('/homepage/featured-programs', {
        method: 'PUT',
        body: JSON.stringify({ programIds }),
      }),
    onSuccess: (data) => {
      if (data) {
        queryClient.setQueryData(HOMEPAGE_KEY, data);
      } else {
        queryClient.invalidateQueries({ queryKey: HOMEPAGE_KEY });
      }
    },
  });
}
