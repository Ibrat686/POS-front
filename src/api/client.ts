import axios, {
  AxiosInstance,
  AxiosError,
  InternalAxiosRequestConfig,
  AxiosResponse,
} from 'axios';
import { v4 as uuidv4 } from 'uuid';
import { SecureStorage } from '@/utils/secureStorage';
import { getAuthStore } from '@/store/authStore';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';
const REFRESH_THRESHOLD_MS = Number(process.env.EXPO_PUBLIC_TOKEN_REFRESH_THRESHOLD_MS ?? 60_000);

// ─── Refresh lock to prevent concurrent refresh calls ────────────────────────

let isRefreshing = false;
let refreshQueue: Array<(token: string) => void> = [];

function processRefreshQueue(token: string) {
  refreshQueue.forEach(resolve => resolve(token));
  refreshQueue = [];
}

// ─── Create Axios instance ────────────────────────────────────────────────────

export const apiClient: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 15_000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// ─── Request interceptor ──────────────────────────────────────────────────────

apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    // Skip auth for public endpoints
    const isPublic =
      config.url?.includes('/auth/login') ||
      config.url?.includes('/auth/refresh') ||
      config.url?.includes('/billing/plans');

    if (!isPublic) {
      // Proactively refresh token if expiring soon
      const expiringSoon = await SecureStorage.isTokenExpiringSoon(REFRESH_THRESHOLD_MS);
      if (expiringSoon && !isRefreshing) {
        try {
          const newToken = await performTokenRefresh();
          if (newToken) {
            config.headers['Authorization'] = `Bearer ${newToken}`;
          }
        } catch {
          // Will 401 and handle in response interceptor
        }
      } else {
        const token = await SecureStorage.getAccessToken();
        if (token) {
          config.headers['Authorization'] = `Bearer ${token}`;
        }
      }

      // Inject tenant + user headers from store
      const { tenantId, userId } = getAuthStore();
      if (tenantId) config.headers['x-tenant-id'] = tenantId;
      if (userId) config.headers['x-user-id'] = userId;
    }

    // Always attach request-id for tracing
    config.headers['x-request-id'] = uuidv4();

    return config;
  },
  error => Promise.reject(error),
);

// ─── Response interceptor ─────────────────────────────────────────────────────

apiClient.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    // Handle 401: try token refresh once
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      if (isRefreshing) {
        // Wait for ongoing refresh
        return new Promise<string>((resolve) => {
          refreshQueue.push(resolve);
        }).then((newToken) => {
          originalRequest.headers['Authorization'] = `Bearer ${newToken}`;
          return apiClient(originalRequest);
        });
      }

      isRefreshing = true;

      try {
        const newToken = await performTokenRefresh();
        if (newToken) {
          processRefreshQueue(newToken);
          originalRequest.headers['Authorization'] = `Bearer ${newToken}`;
          return apiClient(originalRequest);
        }
      } catch {
        // Refresh failed — logout
        processRefreshQueue('');
        await handleAuthExpired();
      } finally {
        isRefreshing = false;
      }
    }

    // Handle 403: clear permission caches if any
    if (error.response?.status === 403) {
      // Just propagate — UI handles gracefully
    }

    return Promise.reject(error);
  },
);

// ─── Token refresh logic ──────────────────────────────────────────────────────

async function performTokenRefresh(): Promise<string | null> {
  const refreshToken = await SecureStorage.getRefreshToken();
  if (!refreshToken) return null;

  // Use a fresh axios instance to avoid interceptor loop
  const response = await axios.post<{ success: boolean; data: { accessToken: string; expiresIn: number } }>(
    `${BASE_URL}/auth/refresh`,
    { refreshToken },
  );

  if (response.data.success) {
    const { accessToken, expiresIn } = response.data.data;
    await SecureStorage.setAccessToken(accessToken);
    await SecureStorage.setTokenExpiry(Date.now() + expiresIn * 1000);
    return accessToken;
  }

  return null;
}

async function handleAuthExpired() {
  await SecureStorage.clearTokens();
  // Signal the auth store to log out
  const { logout } = getAuthStore();
  logout();
}

// ─── Typed request helpers ────────────────────────────────────────────────────

export async function apiGet<T>(
  url: string,
  params?: Record<string, unknown>,
): Promise<T> {
  const res = await apiClient.get<{ success: true; data: T }>(url, { params });
  return res.data.data;
}

export async function apiPost<T>(
  url: string,
  data?: unknown,
  idempotencyKey?: string,
): Promise<T> {
  const headers: Record<string, string> = {};
  if (idempotencyKey) {
    headers['idempotency-key'] = idempotencyKey;
  }
  const res = await apiClient.post<{ success: true; data: T }>(url, data, { headers });
  return res.data.data;
}

export async function apiPatch<T>(url: string, data?: unknown): Promise<T> {
  const res = await apiClient.patch<{ success: true; data: T }>(url, data);
  return res.data.data;
}

export async function apiDelete<T>(url: string): Promise<T> {
  const res = await apiClient.delete<{ success: true; data: T }>(url);
  return res.data.data;
}
