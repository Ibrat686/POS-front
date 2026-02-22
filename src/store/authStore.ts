import { create } from 'zustand';
import type { UserRole } from '@/types/domain';

export interface AuthState {
  isAuthenticated: boolean;
  userId: string | null;
  tenantId: string | null;
  role: UserRole | null;
  name: string | null;
  email: string | null;
  branchIds: string[];

  // Actions
  setAuth: (payload: {
    userId: string;
    tenantId: string;
    role: UserRole;
    name: string;
    email: string;
    branchIds?: string[];
  }) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  isAuthenticated: false,
  userId: null,
  tenantId: null,
  role: null,
  name: null,
  email: null,
  branchIds: [],

  setAuth: (payload) =>
    set({
      isAuthenticated: true,
      userId: payload.userId,
      tenantId: payload.tenantId,
      role: payload.role,
      name: payload.name,
      email: payload.email,
      branchIds: payload.branchIds ?? [],
    }),

  logout: () =>
    set({
      isAuthenticated: false,
      userId: null,
      tenantId: null,
      role: null,
      name: null,
      email: null,
      branchIds: [],
    }),
}));

/**
 * Get auth store state outside of React (used in Axios interceptors).
 */
export function getAuthStore() {
  return useAuthStore.getState();
}
