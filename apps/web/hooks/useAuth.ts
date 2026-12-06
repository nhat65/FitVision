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

export interface RegisterResult {
  email: string;
  requiresVerification: boolean;
  expiresInMinutes: number;
}

export interface VerifyEmailPayload {
  email: string;
  code: string;
}

export interface ResendVerificationPayload {
  email: string;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResetPasswordPayload {
  token: string;
  password: string;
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
      return fetchApi<RegisterResult>("/auth/register", {
        method: "POST",
        body: JSON.stringify(payload),
        skipAuth: true,
      });
    },
  });
}

/** Xác thực email bằng mã 6 số đã gửi qua mail. */
export function useVerifyEmail() {
  return useMutation({
    mutationFn: async (payload: VerifyEmailPayload) => {
      return fetchApi<{ email: string; verified: boolean }>(
        "/auth/verify-email",
        {
          method: "POST",
          body: JSON.stringify(payload),
          skipAuth: true,
        },
      );
    },
  });
}

/** Gửi lại mã xác thực (BE giới hạn 60 giây/lần). */
export function useResendVerification() {
  return useMutation({
    mutationFn: async (payload: ResendVerificationPayload) => {
      return fetchApi<{ email: string; expiresInMinutes: number }>(
        "/auth/resend-verification",
        {
          method: "POST",
          body: JSON.stringify(payload),
          skipAuth: true,
        },
      );
    },
  });
}

/** Yêu cầu link đặt lại mật khẩu qua email. */
export function useForgotPassword() {
  return useMutation({
    mutationFn: async (payload: ForgotPasswordPayload) => {
      return fetchApi<{ message: string }>("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify(payload),
        skipAuth: true,
      });
    },
  });
}

/** Đặt lại mật khẩu bằng token trong link email. */
export function useResetPassword() {
  return useMutation({
    mutationFn: async (payload: ResetPasswordPayload) => {
      return fetchApi<{ message: string }>("/auth/reset-password", {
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