import React from 'react';
import { usePermission } from '@/hooks/usePermission';
import { DashboardScreen } from './DashboardScreen';
import { ManagerDashboardScreen } from './ManagerDashboardScreen';
import { CashierDashboardScreen } from './CashierDashboardScreen';
import { AnalystDashboardScreen } from './AnalystDashboardScreen';

/**
 * Routes to the correct dashboard screen based on the authenticated user's role.
 *
 * super_admin / tenant_admin → Full analytics dashboard (DashboardScreen)
 * manager                    → Analytics + active shift overview (ManagerDashboardScreen)
 * cashier                    → Shift summary + personal metrics (CashierDashboardScreen)
 * analyst                    → Inventory / stock alerts (AnalystDashboardScreen)
 */
export function RoleDashboard() {
  const { role } = usePermission();

  switch (role) {
    case 'super_admin':
    case 'tenant_admin':
      return <DashboardScreen />;
    case 'manager':
      return <ManagerDashboardScreen />;
    case 'analyst':
      return <AnalystDashboardScreen />;
    case 'cashier':
    default:
      return <CashierDashboardScreen />;
  }
}
