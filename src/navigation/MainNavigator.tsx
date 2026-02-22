/**
 * MainNavigator — dynamic role-based bottom tab navigator.
 *
 * ROLE_TABS matrix (from product spec):
 *   seller    : POS, Sync, Settings
 *   inventory : Inventory, Sync, Settings
 *   manager   : POS, Inventory, Dashboard, AI (reorder jobs only), Sync, Settings
 *   owner     : POS, Inventory, Dashboard, AI (full), Billing, Sync, Settings
 *
 * Rules enforced here:
 *   - Unauthorized tabs are NOT registered (no route = no deep-link bypass)
 *   - PermissionGuard wraps screens that need secondary RBAC checks
 *   - Manager sees only AI Jobs (reorder draft), NOT the CEO chat
 *   - Subscription check delegated to SubscriptionGuard inside screens
 */

import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text, View, TouchableOpacity, StyleSheet } from 'react-native';

// ─── Screens ──────────────────────────────────────────────────────────────────
import { POSScreen } from '@/pos/screens/POSScreen';
import { ShiftScreen } from '@/pos/screens/ShiftScreen';
import { RefundScreen } from '@/pos/screens/RefundScreen';
import { InventoryScreen } from '@/inventory/screens/InventoryScreen';
import { StockAdjustScreen } from '@/inventory/screens/StockAdjustScreen';
import { InvoiceScanScreen } from '@/inventory/screens/InvoiceScanScreen';
import { DashboardScreen } from '@/dashboard/screens/DashboardScreen';
import { BillingScreen } from '@/billing/screens/BillingScreen';
import { AIChatScreen } from '@/ai/screens/AIChatScreen';
import { AIJobsScreen } from '@/ai/screens/AIJobsScreen';
import { SyncScreen } from '@/sync/SyncScreen';
import { SettingsScreen } from '@/auth/screens/SettingsScreen';

// ─── Guards & Hooks ───────────────────────────────────────────────────────────
import { PermissionGuard } from '@/components/guards/PermissionGuard';
import { useSyncStore } from '@/store/syncStore';
import { usePermission } from '@/hooks/usePermission';
import { useAuth } from '@/auth/hooks/useAuth';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

// ─── POS Stack ────────────────────────────────────────────────────────────────

function POSStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="POSMain" component={POSScreen} />
      <Stack.Screen name="Shift" component={ShiftScreen} />
      <Stack.Screen name="Refund" component={RefundScreen} />
    </Stack.Navigator>
  );
}

// ─── Inventory Stack ──────────────────────────────────────────────────────────

function InventoryStack() {
  return (
    <PermissionGuard permission="inventory:view">
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="InventoryList" component={InventoryScreen} />
        <Stack.Screen name="StockAdjust" component={StockAdjustScreen} />
        <Stack.Screen name="InvoiceScan" component={InvoiceScanScreen} />
      </Stack.Navigator>
    </PermissionGuard>
  );
}

// ─── AI Stack — owner (full chat + jobs) ──────────────────────────────────────

function AIFullStack() {
  return (
    <PermissionGuard permission="ai:chat">
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="AIChat" component={AIChatScreen} />
        <Stack.Screen name="AIJobs" component={AIJobsScreen} />
      </Stack.Navigator>
    </PermissionGuard>
  );
}

// ─── AI Stack — manager (reorder jobs ONLY, no chat) ─────────────────────────

function AIReorderStack() {
  return (
    <PermissionGuard permission="ai:jobs">
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {/*
         * Manager sees AIJobsScreen directly — no chat access.
         * AIJobsScreen shows reorder suggestions that require manager approval.
         */}
        <Stack.Screen name="AIJobsOnly" component={AIJobsScreen} />
      </Stack.Navigator>
    </PermissionGuard>
  );
}

// ─── Tab bar icon ─────────────────────────────────────────────────────────────

function TabIcon({
  emoji,
  label,
  focused,
  badge,
}: {
  emoji: string;
  label: string;
  focused: boolean;
  badge?: number;
}) {
  return (
    <View style={tabStyles.iconWrapper}>
      <Text style={{ fontSize: 22, opacity: focused ? 1 : 0.6 }}>{emoji}</Text>
      <Text style={[tabStyles.label, focused && tabStyles.labelActive]}>
        {label}
      </Text>
      {badge != null && badge > 0 && (
        <View style={tabStyles.badge}>
          <Text style={tabStyles.badgeText}>{badge > 99 ? '99+' : badge}</Text>
        </View>
      )}
    </View>
  );
}

// ─── Main tab navigator ───────────────────────────────────────────────────────

export function MainNavigator() {
  const { can, role } = usePermission();
  const { logout } = useAuth();
  const pendingCount = useSyncStore(s => s.pendingCount);

  // Distinguish owner (full AI) vs manager (reorder-only AI)
  const isOwner = role === 'tenant_admin' || role === 'super_admin';
  const isManager = role === 'manager';

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: true,
        tabBarShowLabel: false,
        tabBarStyle: styles.tabBar,
        headerRight: () => (
          <View style={styles.headerRight}>
            {pendingCount > 0 && (
              <View style={styles.syncBadge}>
                <Text style={styles.syncBadgeText}>{pendingCount} pending</Text>
              </View>
            )}
            <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
              <Text style={styles.logoutText}>Logout</Text>
            </TouchableOpacity>
          </View>
        ),
        headerTitleStyle: { fontWeight: '700' as const, fontSize: 17 },
      }}
    >
      {/* ─── POS — seller, manager, owner ──────────────────────────────── */}
      {can('pos:view') && (
        <Tab.Screen
          name="POSTab"
          component={POSStack}
          options={{
            title: 'POS',
            tabBarIcon: ({ focused }) => (
              <TabIcon emoji="🛒" label="POS" focused={focused} />
            ),
          }}
        />
      )}

      {/* ─── Inventory — inventory role, manager, owner ────────────────── */}
      {can('inventory:view') && (
        <Tab.Screen
          name="InventoryTab"
          component={InventoryStack}
          options={{
            title: 'Inventory',
            tabBarIcon: ({ focused }) => (
              <TabIcon emoji="📦" label="Inventory" focused={focused} />
            ),
          }}
        />
      )}

      {/* ─── Dashboard — manager, owner ────────────────────────────────── */}
      {can('analytics:view') && (
        <Tab.Screen
          name="DashboardTab"
          component={DashboardScreen}
          options={{
            title: 'Dashboard',
            tabBarIcon: ({ focused }) => (
              <TabIcon emoji="📊" label="Analytics" focused={focused} />
            ),
          }}
        />
      )}

      {/* ─── AI — owner: full chat; manager: reorder jobs only ─────────── */}
      {isOwner && can('ai:chat') && (
        <Tab.Screen
          name="AITab"
          component={AIFullStack}
          options={{
            title: 'AI Copilot',
            tabBarIcon: ({ focused }) => (
              <TabIcon emoji="🤖" label="AI" focused={focused} />
            ),
          }}
        />
      )}
      {isManager && can('ai:jobs') && (
        <Tab.Screen
          name="AIReorderTab"
          component={AIReorderStack}
          options={{
            title: 'Reorder AI',
            tabBarIcon: ({ focused }) => (
              <TabIcon emoji="🤖" label="Reorder" focused={focused} />
            ),
          }}
        />
      )}

      {/* ─── Billing — owner only ──────────────────────────────────────── */}
      {can('billing:view') && (
        <Tab.Screen
          name="BillingTab"
          component={BillingScreen}
          options={{
            title: 'Billing',
            tabBarIcon: ({ focused }) => (
              <TabIcon emoji="💳" label="Billing" focused={focused} />
            ),
          }}
        />
      )}

      {/* ─── Sync — ALL roles ──────────────────────────────────────────── */}
      <Tab.Screen
        name="SyncTab"
        component={SyncScreen}
        options={{
          title: 'Sync',
          tabBarIcon: ({ focused }) => (
            <TabIcon
              emoji="🔄"
              label="Sync"
              focused={focused}
              badge={pendingCount > 0 ? pendingCount : undefined}
            />
          ),
        }}
      />

      {/* ─── Settings — ALL roles ──────────────────────────────────────── */}
      <Tab.Screen
        name="SettingsTab"
        component={SettingsScreen}
        options={{
          title: 'Settings',
          tabBarIcon: ({ focused }) => (
            <TabIcon emoji="⚙️" label="Settings" focused={focused} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: { height: 70, paddingBottom: 8 },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginRight: 12,
  },
  syncBadge: {
    backgroundColor: '#fef3c7',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  syncBadgeText: { fontSize: 11, color: '#d97706', fontWeight: '600' },
  logoutBtn: {
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  logoutText: { fontSize: 13, color: '#374151', fontWeight: '600' },
});

const tabStyles = StyleSheet.create({
  iconWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 4,
    position: 'relative',
  },
  label: { fontSize: 10, color: '#9ca3af', marginTop: 2 },
  labelActive: { color: '#1a56db', fontWeight: '700' },
  badge: {
    position: 'absolute',
    top: -2,
    right: -8,
    backgroundColor: '#dc2626',
    borderRadius: 8,
    paddingHorizontal: 4,
    paddingVertical: 1,
    minWidth: 16,
    alignItems: 'center',
  },
  badgeText: { fontSize: 9, color: '#fff', fontWeight: '700' },
});
