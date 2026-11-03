/**
 * Cấu hình URL backend dùng chung.
 * Tách riêng khỏi `api.ts` để `auth-store.ts` có thể dùng mà không tạo import vòng.
 */
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export const API_PREFIX = '/api';

/** Ghép endpoint (dạng `/auth/login`) thành URL tuyệt đối tới backend. */
export function buildApiUrl(endpoint: string): string {
  if (endpoint.startsWith('http://') || endpoint.startsWith('https://')) {
    return endpoint;
  }

  const withSlash = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const withPrefix =
    withSlash.startsWith(`${API_PREFIX}/`) || withSlash === API_PREFIX
      ? withSlash
      : `${API_PREFIX}${withSlash}`;

  return `${API_BASE_URL}${withPrefix}`;
}
