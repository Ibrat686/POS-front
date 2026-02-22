import {
  hasPermission,
  hasAnyPermission,
  hasAllPermissions,
  canQueueOfflineEvent,
  ROLE_PERMISSIONS,
} from '../../src/rbac/permissions';
import type { UserRole } from '../../src/types/domain';

describe('RBAC', () => {
  describe('hasPermission', () => {
    // Owner (tenant_admin) — full access
    it('owner has full access', () => {
      expect(hasPermission('tenant_admin', 'pos:create_order')).toBe(true);
      expect(hasPermission('tenant_admin', 'analytics:view')).toBe(true);
      expect(hasPermission('tenant_admin', 'billing:view')).toBe(true);
      expect(hasPermission('tenant_admin', 'ai:chat')).toBe(true);
    });

    // Seller (cashier) — limited
    it('cashier cannot access analytics', () => {
      expect(hasPermission('cashier', 'analytics:view')).toBe(false);
    });
    it('cashier cannot access billing', () => {
      expect(hasPermission('cashier', 'billing:view')).toBe(false);
    });
    it('cashier cannot use AI', () => {
      expect(hasPermission('cashier', 'ai:chat')).toBe(false);
    });
    it('cashier cannot access inventory write', () => {
      expect(hasPermission('cashier', 'inventory:adjust')).toBe(false);
    });
    it('cashier CAN view POS and open shift', () => {
      expect(hasPermission('cashier', 'pos:view')).toBe(true);
      expect(hasPermission('cashier', 'pos:open_shift')).toBe(true);
    });

    // Analyst (inventory role)
    it('analyst cannot access POS checkout', () => {
      expect(hasPermission('analyst', 'pos:create_order')).toBe(false);
    });
    it('analyst can view and adjust inventory', () => {
      expect(hasPermission('analyst', 'inventory:view')).toBe(true);
      expect(hasPermission('analyst', 'inventory:adjust')).toBe(true);
    });

    // Manager — no billing
    it('manager cannot access billing', () => {
      expect(hasPermission('manager', 'billing:view')).toBe(false);
    });
    it('manager can use AI', () => {
      expect(hasPermission('manager', 'ai:chat')).toBe(true);
    });
    it('manager can view analytics', () => {
      expect(hasPermission('manager', 'analytics:view')).toBe(true);
    });
  });

  describe('hasAnyPermission', () => {
    it('returns true if any permission matches', () => {
      expect(hasAnyPermission('cashier', ['billing:view', 'pos:create_order'])).toBe(true);
    });
    it('returns false if no permissions match', () => {
      expect(hasAnyPermission('cashier', ['billing:view', 'ai:chat'])).toBe(false);
    });
  });

  describe('hasAllPermissions', () => {
    it('returns true only if all permissions match', () => {
      expect(hasAllPermissions('tenant_admin', ['pos:create_order', 'billing:view'])).toBe(true);
      expect(hasAllPermissions('cashier', ['pos:create_order', 'billing:view'])).toBe(false);
    });
  });

  describe('canQueueOfflineEvent', () => {
    it('cashier can queue order events', () => {
      expect(canQueueOfflineEvent('cashier', 'order.create')).toBe(true);
      expect(canQueueOfflineEvent('cashier', 'shift.open')).toBe(true);
    });

    it('cashier cannot queue stock events', () => {
      expect(canQueueOfflineEvent('cashier', 'stock.adjustment')).toBe(false);
    });

    it('analyst can queue stock events', () => {
      expect(canQueueOfflineEvent('analyst', 'stock.adjustment')).toBe(true);
    });

    it('analyst cannot queue order events', () => {
      expect(canQueueOfflineEvent('analyst', 'order.create')).toBe(false);
    });

    it('unknown event type returns false', () => {
      expect(canQueueOfflineEvent('tenant_admin', 'unknown.event')).toBe(false);
    });
  });

  describe('ROLE_PERMISSIONS completeness', () => {
    const roles: UserRole[] = ['super_admin', 'tenant_admin', 'manager', 'cashier', 'analyst'];

    it('all roles have a permissions array', () => {
      for (const role of roles) {
        expect(Array.isArray(ROLE_PERMISSIONS[role])).toBe(true);
      }
    });

    it('super_admin and tenant_admin have identical permissions', () => {
      const superPerms = new Set(ROLE_PERMISSIONS['super_admin']);
      const ownerPerms = new Set(ROLE_PERMISSIONS['tenant_admin']);
      expect(superPerms).toEqual(ownerPerms);
    });
  });
});
