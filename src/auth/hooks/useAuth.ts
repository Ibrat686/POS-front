import { useAuthStore } from '@/store/authStore';
import { AuthService } from '../services/authService';

export function useAuth() {
  const store = useAuthStore();

  return {
    isAuthenticated: store.isAuthenticated,
    user: {
      id: store.userId,
      name: store.name,
      email: store.email,
      role: store.role,
      tenantId: store.tenantId,
      branchIds: store.branchIds,
    },
    logout: () => AuthService.logout(),
  };
}
