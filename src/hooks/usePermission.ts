import { useAuthStore } from '@/store/authStore';
import { hasPermission, hasAnyPermission, hasAllPermissions } from '@/rbac/permissions';
import type { Permission } from '@/rbac/permissions';
import type { UserRole } from '@/types/domain';

export function usePermission() {
  const role = useAuthStore(s => s.role);

  return {
    can: (permission: Permission): boolean => {
      if (!role) return false;
      return hasPermission(role as UserRole, permission);
    },
    canAny: (permissions: Permission[]): boolean => {
      if (!role) return false;
      return hasAnyPermission(role as UserRole, permissions);
    },
    canAll: (permissions: Permission[]): boolean => {
      if (!role) return false;
      return hasAllPermissions(role as UserRole, permissions);
    },
    role,
  };
}
