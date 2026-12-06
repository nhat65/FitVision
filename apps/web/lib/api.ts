import { getAccessToken, refreshAccessToken, clearTokens } from './auth-store';
import { API_BASE_URL, buildApiUrl } from './api-config';

export { API_BASE_URL };

export interface FetchApiOptions extends RequestInit {
  /** Bỏ qua gắn access token + bỏ qua cơ chế silent refresh */
  skipAuth?: boolean;
}

export interface ApiResponse<T = any> {
  status?: boolean;
  message?: string;
  data?: T;
  [key: string]: any;
}

/** Lỗi từ API, giữ thêm HTTP status và mã lỗi để UI xử lý riêng từng trường hợp. */
export class ApiError extends Error {
  status: number;
  code?: string;
  payload?: unknown;

  constructor(message: string, status: number, payload?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.payload = payload;

    const code = (payload as { code?: unknown } | undefined)?.code;
    if (typeof code === 'string') {
      this.code = code;
    }
  }
}

/**
 * Gộp các lần refresh đồng thời: nếu nhiều request cùng nhận 401,
 * chỉ 1 request gọi /auth/refresh, các request còn lại chờ chung kết quả.
 */
let refreshPromise: Promise<boolean> | null = null;

function refreshOnce(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = refreshAccessToken().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== 'object') return fallback;

  const record = payload as Record<string, unknown>;
  const message = record.message ?? record.error ?? record.msg;

  if (Array.isArray(message)) {
    return message.map(String).join(', ');
  }
  if (typeof message === 'string' && message.trim()) {
    return message;
  }
  return fallback;
}

async function parseResponseBody(response: Response): Promise<any> {
  if (response.status === 204) return undefined;

  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return response.json().catch(() => undefined);
  }
  return response.text();
}

function handleSessionExpired() {
  clearTokens();

  if (typeof window === 'undefined') return;
  // Tránh vòng lặp redirect khi đang ở trang login
  if (window.location.pathname.startsWith('/login')) return;

  window.location.href = '/login';
}

async function sendRequest(url: string, options: RequestInit) {
  try {
    return await fetch(url, options);
  } catch (networkError: any) {
    console.error('[fetchApi] Network error:', networkError);
    throw new Error(networkError?.message || 'Lỗi kết nối mạng đến máy chủ');
  }
}

/**
 * Wrapper gọi API backend:
 * - Tự ghép `API_BASE_URL` + prefix `/api`
 * - Tự gắn `Authorization: Bearer <accessToken>`
 * - Gặp 401 → silent refresh → retry 1 lần
 * - Unwrap envelope `{ status, message, data }` của NestJS
 */
export async function fetchApi<T = any>(
  endpoint: string,
  options: FetchApiOptions = {},
): Promise<T> {
  const { skipAuth = false, headers, ...customOptions } = options;

  const url = buildApiUrl(endpoint);
  const requestHeaders = new Headers(headers);

  const isFormData =
    typeof FormData !== 'undefined' && customOptions.body instanceof FormData;

  // Chỉ set JSON khi thực sự có body và body không phải FormData
  if (
    !isFormData &&
    customOptions.body != null &&
    !requestHeaders.has('Content-Type')
  ) {
    requestHeaders.set('Content-Type', 'application/json');
  }

  if (!skipAuth) {
    const token = getAccessToken();
    if (token) {
      requestHeaders.set('Authorization', `Bearer ${token}`);
    }
  }

  let response = await sendRequest(url, {
    ...customOptions,
    headers: requestHeaders,
  });

  // 401 → access token hết hạn → thử refresh rồi gửi lại đúng 1 lần
  const canRefresh = !skipAuth && !endpoint.includes('/auth/refresh');

  if (response.status === 401 && canRefresh) {
    const refreshed = await refreshOnce();

    if (!refreshed) {
      handleSessionExpired();
      throw new Error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
    }

    const newToken = getAccessToken();
    if (newToken) {
      requestHeaders.set('Authorization', `Bearer ${newToken}`);
    }

    response = await sendRequest(url, {
      ...customOptions,
      headers: requestHeaders,
    });

    // Refresh "thành công" nhưng vẫn 401 → token không dùng được
    if (response.status === 401) {
      handleSessionExpired();
      throw new Error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
    }
  }

  const result = await parseResponseBody(response);

  if (!response.ok) {
    throw new ApiError(
      extractErrorMessage(result, `HTTP error! status: ${response.status}`),
      response.status,
      result,
    );
  }

  // Envelope chuẩn của BE: { status: boolean, message: string, data: T }
  if (result && typeof result === 'object') {
    if ((result as ApiResponse).status === false) {
      throw new ApiError(
        extractErrorMessage(result, 'Thao tác không thành công'),
        response.status,
        result,
      );
    }
    if ((result as ApiResponse).data !== undefined) {
      return (result as ApiResponse<T>).data as T;
    }
  }

  return result as T;
}
