import { buildApiUrl } from './api-config';

export interface AuthUser {
  id: string;
  userId?: string;
  fullName?: string;
  /** Alias của `fullName` để header/UI dùng thống nhất */
  name?: string;
  email: string;
  role?: string;
  weight?: number;
  height?: number;
  fitnessGoal?: string;
  fitnessLevel?: string;
  aiMonitoring?: boolean;
  dateOfBirth?: string;
}

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  user?: AuthUser;
}

const ACCESS_TOKEN_KEY = 'fitvision_access_token';
const REFRESH_TOKEN_KEY = 'fitvision_refresh_token';
const USER_KEY = 'fitvision_user_data';

// Get access token
export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

// Get refresh token
export function getRefreshToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

// Save tokens
export function saveTokens(tokens: TokenResponse) {
  if (typeof window === 'undefined') return;

  localStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);

  if (tokens.user) {
    // BE trả `fullName`, UI đang đọc `name` → chuẩn hoá tại một chỗ
    const user: AuthUser = {
      ...tokens.user,
      name: tokens.user.name ?? tokens.user.fullName,
    };
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }
}

// Clear tokens
export function clearTokens() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

// Get stored user
export function getStoredUser(): AuthUser | null {
  if (typeof window === 'undefined') return null;

  const userData = localStorage.getItem(USER_KEY);
  if (!userData) return null;

  try {
    return JSON.parse(userData) as AuthUser;
  } catch {
    return null;
  }
}

// Check if user is authenticated
export function isAuthenticated(): boolean {
  return getAccessToken() !== null;
}

/**
 * Gọi API refresh của BE và lưu token mới.
 * Trả về `true` nếu refresh thành công.
 *
 * Lưu ý: BE hiện KHÔNG rotate refresh token (hướng 1), nên response trả lại
 * đúng refresh token cũ. Vẫn đọc `data.refreshToken` để tương thích nếu sau này
 * BE bật rotation.
 */
export async function refreshAccessToken(): Promise<boolean> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    return false;
  }

  try {
    const response = await fetch(buildApiUrl('/auth/refresh'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });

    if (!response.ok) {
      // Token bị revoke / hết hạn → xoá phiên
      if (response.status === 401 || response.status === 403) {
        clearTokens();
      }
      return false;
    }

    const payload = await response.json();
    // BE bọc trong { status, message, data }
    const data: TokenResponse | undefined = payload?.data ?? payload;

    if (!data?.accessToken) {
      clearTokens();
      return false;
    }

    saveTokens({
      accessToken: data.accessToken,
      refreshToken: data.refreshToken ?? refreshToken,
      user: data.user,
    });

    return true;
  } catch (error) {
    // Lỗi mạng: giữ nguyên phiên, lần gọi sau sẽ thử refresh lại
    console.error('[auth] Refresh token failed:', error);
    return false;
  }
}
