import { useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchApi } from "@/lib/api";
import {
  saveTokens,
  clearTokens,
  getRefreshToken,
  type TokenResponse,
} from "@/lib/auth-store";

/* ---------- Types ---------- */

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  confirmPassword: string;
}

/** Shape token mà backend trả trong `data` sau login */
export type LoginResult = TokenResponse;

/* ---------- Mutations ---------- */

export function useLogin() {
  return useMutation({
    mutationFn: async (payload: LoginPayload) => {
      // skipAuth: chưa có token khi login
      const data = await fetchApi<LoginResult>("/auth/login", {
        method: "POST",
        body: JSON.stringify(payload),
        skipAuth: true,
      });
      return data;
    },
    onSuccess: (data) => {
      // Lưu access/refresh token + user vào localStorage
      saveTokens(data);
    },
  });
}

export function useRegister() {
  return useMutation({
    mutationFn: async (payload: RegisterPayload) => {
      return fetchApi("/auth/register", {
        method: "POST",
        body: JSON.stringify(payload),
        skipAuth: true,
      });
    },
  });
}

/**
 * Đăng xuất: thu hồi refresh token ở BE rồi xoá phiên phía client.
 * Kể cả BE lỗi vẫn xoá token local để người dùng không bị kẹt.
 */
export function useLogout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const refreshToken = getRefreshToken();
      if (!refreshToken) return;

      try {
        await fetchApi("/auth/logout", {
          method: "POST",
          body: JSON.stringify({ refreshToken }),
          // Endpoint logout không cần access token → tránh kích hoạt refresh flow
          skipAuth: true,
        });
      } catch (error) {
        console.warn("[logout] Không thu hồi được refresh token:", error);
      }
    },
    onSettled: () => {
      clearTokens();
      queryClient.clear();
    },
  });
}