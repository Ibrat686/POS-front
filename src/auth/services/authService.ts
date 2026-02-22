import { apiClient } from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';
import { SecureStorage } from '@/utils/secureStorage';
import { useAuthStore } from '@/store/authStore';
import type {
  LoginRequest,
  LoginResponseData,
  RefreshResponseData,
} from '@/types/api';
import type { UserRole } from '@/types/domain';

export const AuthService = {
  async login(credentials: LoginRequest): Promise<LoginResponseData> {
    const res = await apiClient.post<{ success: true; data: LoginResponseData }>(
      ENDPOINTS.AUTH.LOGIN,
      credentials,
    );
    const data = res.data.data;

    // Persist tokens
    await SecureStorage.setAccessToken(data.accessToken);
    await SecureStorage.setRefreshToken(data.refreshToken);
    await SecureStorage.setTokenExpiry(Date.now() + data.expiresIn * 1000);

    // Hydrate Zustand store
    useAuthStore.getState().setAuth({
      userId: data.user.id,
      tenantId: data.user.tenantId,
      role: data.user.role as UserRole,
      name: data.user.name,
      email: data.user.email,
    });

    return data;
  },

  async logout(): Promise<void> {
    const refreshToken = await SecureStorage.getRefreshToken();
    if (refreshToken) {
      try {
        await apiClient.post(ENDPOINTS.AUTH.LOGOUT, { refreshToken });
      } catch {
        // Ignore errors on logout — clear locally regardless
      }
    }
    await SecureStorage.clearTokens();
    useAuthStore.getState().logout();
  },

  async refresh(): Promise<string | null> {
    const refreshToken = await SecureStorage.getRefreshToken();
    if (!refreshToken) return null;

    const res = await apiClient.post<{ success: true; data: RefreshResponseData }>(
      ENDPOINTS.AUTH.REFRESH,
      { refreshToken },
    );
    const { accessToken, expiresIn } = res.data.data;
    await SecureStorage.setAccessToken(accessToken);
    await SecureStorage.setTokenExpiry(Date.now() + expiresIn * 1000);
    return accessToken;
  },

  /**
   * Restore session from SecureStore on app startup.
   * Returns true if a valid token was found.
   */
  async restoreSession(): Promise<boolean> {
    const token = await SecureStorage.getAccessToken();
    if (!token) return false;

    try {
      const res = await apiClient.get<{
        success: true;
        data: { sub: string; tenantId: string; role: UserRole; branchIds: string[] };
      }>(ENDPOINTS.AUTH.VERIFY, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const { sub, tenantId, role, branchIds } = res.data.data;

      useAuthStore.getState().setAuth({
        userId: sub,
        tenantId,
        role,
        name: '', // will be updated when /auth/me is called
        email: '',
        branchIds,
      });
      return true;
    } catch {
      // Token invalid or expired — try refresh
      try {
        const newToken = await AuthService.refresh();
        if (newToken) {
          const res2 = await apiClient.get<{
            success: true;
            data: { sub: string; tenantId: string; role: UserRole; branchIds: string[] };
          }>(ENDPOINTS.AUTH.VERIFY, {
            headers: { Authorization: `Bearer ${newToken}` },
          });
          const { sub, tenantId, role, branchIds } = res2.data.data;
          useAuthStore.getState().setAuth({ userId: sub, tenantId, role, name: '', email: '', branchIds });
          return true;
        }
      } catch {
        await SecureStorage.clearTokens();
      }
      return false;
    }
  },
};
