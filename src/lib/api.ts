import { authClient } from './auth-client';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

interface RequestOptions extends RequestInit {
  requireAuth?: boolean;
}

let cachedToken: string | null = null;
let cachedTokenExpiresAt = 0;
let pendingTokenPromise: Promise<string | null> | null = null;

let cachedCategoriesPayload: ApiResponse<unknown> | null = null;
let cachedCategoriesExpiresAt = 0;

function readJwtExpiryMs(token: string): number {
  try {
    const payloadPart = token.split('.')[1];
    if (!payloadPart) return Date.now() + 2 * 60 * 1000;
    const base64 = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
    const json = JSON.parse(atob(base64)) as { exp?: number };
    if (typeof json.exp === 'number') {
      return json.exp * 1000 - 30_000;
    }
  } catch {
    // Fallback TTL below
  }
  return Date.now() + 2 * 60 * 1000;
}

export function clearCachedAuthToken(): void {
  cachedToken = null;
  cachedTokenExpiresAt = 0;
  pendingTokenPromise = null;
}

export function clearCategoriesCache(): void {
  cachedCategoriesPayload = null;
  cachedCategoriesExpiresAt = 0;
}

async function getBearerToken(forceRefresh = false): Promise<string | null> {
  const now = Date.now();
  if (!forceRefresh && cachedToken && now < cachedTokenExpiresAt) {
    return cachedToken;
  }

  if (!forceRefresh && pendingTokenPromise) {
    return pendingTokenPromise;
  }

  pendingTokenPromise = (async () => {
    try {
      const res = await authClient.token();
      const token = res?.data?.token ?? null;
      if (token) {
        cachedToken = token;
        cachedTokenExpiresAt = Math.min(readJwtExpiryMs(token), Date.now() + 3 * 60 * 1000);
      } else {
        clearCachedAuthToken();
      }
      return token;
    } catch {
      clearCachedAuthToken();
      return null;
    } finally {
      pendingTokenPromise = null;
    }
  })();

  return pendingTokenPromise;
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<ApiResponse<T>> {
  const { requireAuth = false, headers, ...rest } = options;
  const method = (rest.method || 'GET').toUpperCase();

  if (
    method === 'GET' &&
    !requireAuth &&
    endpoint === '/categories' &&
    cachedCategoriesPayload &&
    Date.now() < cachedCategoriesExpiresAt
  ) {
    return cachedCategoriesPayload as ApiResponse<T>;
  }

  const executeFetch = async (forceRefreshToken: boolean) => {
    const requestHeaders = new Headers(headers);
    if (!requestHeaders.has('Content-Type') && !(rest.body instanceof FormData)) {
      requestHeaders.set('Content-Type', 'application/json');
    }

    if (requireAuth) {
      const token = await getBearerToken(forceRefreshToken);
      if (token) {
        requestHeaders.set('Authorization', `Bearer ${token}`);
      }
    }

    return fetch(`${API_BASE_URL}${endpoint}`, {
      ...rest,
      headers: requestHeaders,
      credentials: 'include',
    });
  };

  let response = await executeFetch(false);

  if (requireAuth && response.status === 401) {
    clearCachedAuthToken();
    response = await executeFetch(true);
  }

  const payload = (await response.json()) as ApiResponse<T>;

  if (!response.ok || !payload.success) {
    throw new Error(payload.message || 'Request failed');
  }

  if (method === 'GET' && !requireAuth && endpoint === '/categories') {
    cachedCategoriesPayload = payload;
    cachedCategoriesExpiresAt = Date.now() + 30_000;
  } else if (method !== 'GET' && endpoint.startsWith('/categories')) {
    clearCategoriesCache();
  }

  return payload;
}
