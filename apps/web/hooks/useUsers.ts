import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchApi } from '@/lib/api';

export interface UserAccount {
  id?: string;
  email: string;
  role?: 'admin' | 'user' | string;
}

export interface UserItem {
  id: string;
  fullName?: string;
  name?: string;
  email: string;
  weight?: number;
  height?: number;
  avatarUrl?: string;
  dateOfBirth?: string;
  fitnessLevel?: string;
  fitnessGoal?: string;
  accountId?: string;
  account?: UserAccount;
  role?: string;
  createdAt?: string;
  updatedAt?: string;
  lastActive?: string | Date | null;
  workoutsSessions?: number;
  currentProgram?: string | null;
}

export interface CreateProfileInput {
  fullName: string;
  dateOfBirth: string;
  height: number;
  weight: number;
  fitnessLevel?: string;
  fitnessGoal?: string;
  avatar?: File;
}

export interface UpdateUserInput {
  id: string;
  fullName?: string;
  weight?: number;
  height?: number;
  dateOfBirth?: string;
  fitnessLevel?: string;
  fitnessGoal?: string;
  avatar?: File;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

// 1. Hook lấy danh sách users (dành cho Admin, phân trang + lọc server-side)
export interface UserListParams {
  page?: number;
  limit?: number;
  search?: string;
  role?: string;
  fitnessGoal?: string;
  fitnessLevel?: string;
  sort?: string;
}

export interface UserListResponse {
  items: UserItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

function mapUser(u: any): UserItem {
  return {
    id: u.id || u.userId,
    fullName: u.fullName || u.userName || 'N/A',
    name: u.fullName || u.userName || 'N/A',
    email: u.account?.email || u.email || 'N/A',
    weight: u.weight,
    height: u.height,
    avatarUrl: u.avatarUrl,
    dateOfBirth: u.dateOfBirth,
    fitnessLevel: u.fitnessLevel,
    fitnessGoal: u.fitnessGoal,
    accountId: u.accountId || u.account?.id,
    account: u.account,
    role: u.role || u.account?.role,
    createdAt: u.createdAt,
    updatedAt: u.updatedAt,
    lastActive: u.lastActive || null,
    workoutsSessions: u.workoutsSessions || 0,
    currentProgram: u.currentProgram || null,
  };
}

export function useUsers(params: UserListParams = {}) {
  const searchParams = new URLSearchParams();
  searchParams.set('page', String(params.page ?? 1));
  searchParams.set('limit', String(params.limit ?? 20));
  if (params.search?.trim()) searchParams.set('search', params.search.trim());
  if (params.role) searchParams.set('role', params.role);
  if (params.fitnessGoal) searchParams.set('fitnessGoal', params.fitnessGoal);
  if (params.fitnessLevel)
    searchParams.set('fitnessLevel', params.fitnessLevel);
  if (params.sort) searchParams.set('sort', params.sort);

  return useQuery<UserListResponse>({
    queryKey: ['users', 'list', params],
    queryFn: async () => {
      const response = await fetchApi<UserListResponse>(
        `/users?${searchParams.toString()}`,
      );
      return {
        items: (response?.items || []).map(mapUser),
        total: response?.total ?? 0,
        page: response?.page ?? params.page ?? 1,
        limit: response?.limit ?? params.limit ?? 20,
        totalPages: response?.totalPages ?? 1,
      };
    },
    placeholderData: (previous) => previous,
  });
}

// 2. Hook lấy chi tiết user theo ID (Admin view staff/user profile)
export function useUser(id: string | null | undefined) {
  return useQuery<UserItem>({
    queryKey: ['users', id],
    queryFn: () => fetchApi<UserItem>(`/users/${id}`),
    enabled: Boolean(id),
  });
}

// 3. Hook lấy thông tin Profile của chính user đang đăng nhập
export function useUserProfile(enabled = true) {
  return useQuery<UserItem>({
    queryKey: ['users', 'profile'],
    queryFn: () => fetchApi<UserItem>('/users/me'),
    enabled,
  });
}

// 3.1. Hook tạo profile cho user đang đăng nhập
export function useCreateProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ avatar, ...data }: CreateProfileInput) => {
      const formData = new FormData();

      Object.entries(data).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          formData.append(key, String(value));
        }
      });

      if (avatar) {
        formData.append('image', avatar);
      }

      return fetchApi<UserItem>('/users/me/profile', {
        method: 'POST',
        body: formData,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
}

// 4. Hook cập nhật thông tin user profile
export function useUpdateProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, avatar, ...data }: UpdateUserInput) => {
      const formData = new FormData();
      formData.append('id', id);

      Object.entries(data).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          formData.append(key, String(value));
        }
      });

      if (avatar) {
        formData.append('image', avatar);
      }

      return fetchApi<UserItem>('/users/me', {
        method: 'PUT',
        body: formData,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
}

// 4.1. Hook đổi mật khẩu
export function useChangePassword() {
  return useMutation({
    mutationFn: (data: ChangePasswordInput) =>
      fetchApi<{ status: boolean; message: string }>('/users/me/change-password', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
  });
}

// 5. Hook xóa user
export function useDeleteUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: string) =>
      fetchApi<{ status: boolean; message: string }>(`/users/${userId}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
}

