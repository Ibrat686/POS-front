import type { UserRole } from '@/types/domain';

// ─── Permission Keys ──────────────────────────────────────────────────────────

export type Permission =
  // POS
  | 'pos:view'
  | 'pos:open_shift'
  | 'pos:close_shift'
  | 'pos:create_order'
  | 'pos:apply_discount'
  | 'pos:refund'
  // Inventory
  | 'inventory:view'
  | 'inventory:adjust'
  | 'inventory:receive'
  | 'inventory:transfer'
  | 'inventory:count'
  | 'inventory:ai_parse'
  // Dashboard / Analytics
  | 'analytics:view'
  | 'analytics:branch_compare'
  // Billing
  | 'billing:view'
  | 'billing:change_plan'
  // AI
  | 'ai:chat'
  | 'ai:jobs'
  | 'ai:budget_manage'
  // Users / Settings
  | 'settings:view'
  | 'settings:manage_users'
  | 'settings:manage_branches';

// ─── Role → Permission matrix ─────────────────────────────────────────────────

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  super_admin: [
    'pos:view', 'pos:open_shift', 'pos:close_shift', 'pos:create_order',
    'pos:apply_discount', 'pos:refund',
    'inventory:view', 'inventory:adjust', 'inventory:receive',
    'inventory:transfer', 'inventory:count', 'inventory:ai_parse',
    'analytics:view', 'analytics:branch_compare',
    'billing:view', 'billing:change_plan',
    'ai:chat', 'ai:jobs', 'ai:budget_manage',
    'settings:view', 'settings:manage_users', 'settings:manage_branches',
  ],
  tenant_admin: [
    'pos:view', 'pos:open_shift', 'pos:close_shift', 'pos:create_order',
    'pos:apply_discount', 'pos:refund',
    'inventory:view', 'inventory:adjust', 'inventory:receive',
    'inventory:transfer', 'inventory:count', 'inventory:ai_parse',
    'analytics:view', 'analytics:branch_compare',
    'billing:view', 'billing:change_plan',
    'ai:chat', 'ai:jobs', 'ai:budget_manage',
    'settings:view', 'settings:manage_users', 'settings:manage_branches',
  ],
  manager: [
    'pos:view', 'pos:open_shift', 'pos:close_shift', 'pos:create_order',
    'pos:apply_discount', 'pos:refund',
    'inventory:view', 'inventory:adjust', 'inventory:receive',
    'inventory:transfer', 'inventory:count', 'inventory:ai_parse',
    'analytics:view', 'analytics:branch_compare',
    'ai:chat', 'ai:jobs',
    'settings:view',
    // billing:view intentionally EXCLUDED for manager
  ],
  cashier: [
    'pos:view', 'pos:open_shift', 'pos:close_shift', 'pos:create_order',
    // No discount (must be explicitly granted by manager in UI)
    // No refund by default (can be enabled per tenant)
    // No inventory, analytics, billing, AI
  ],
  analyst: [
    'inventory:view', 'inventory:adjust', 'inventory:receive',
    'inventory:transfer', 'inventory:count', 'inventory:ai_parse',
    // No POS checkout
    // No analytics by default (analyst = inventory role in this system)
    // No billing, AI chat
  ],
};

// ─── Permission check ─────────────────────────────────────────────────────────

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function hasAnyPermission(role: UserRole, permissions: Permission[]): boolean {
  return permissions.some(p => hasPermission(role, p));
}

export function hasAllPermissions(role: UserRole, permissions: Permission[]): boolean {
  return permissions.every(p => hasPermission(role, p));
}

// ─── Offline guard ────────────────────────────────────────────────────────────

/**
 * Returns true if an offline sync event type is permitted for this role.
 * Prevents unauthorized events from being queued even when offline.
 */
export function canQueueOfflineEvent(
  role: UserRole,
  eventType: string,
): boolean {
  const MAP: Record<string, Permission> = {
    'order.create': 'pos:create_order',
    'order.pay': 'pos:create_order',
    'order.cancel': 'pos:create_order',
    'shift.open': 'pos:open_shift',
    'shift.close': 'pos:close_shift',
    'stock.adjustment': 'inventory:adjust',
  };
  const perm = MAP[eventType];
  if (!perm) return false;
  return hasPermission(role, perm);
}
