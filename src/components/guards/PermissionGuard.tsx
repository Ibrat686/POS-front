import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { usePermission } from '@/hooks/usePermission';
import type { Permission } from '@/rbac/permissions';

interface Props {
  permission: Permission;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function PermissionGuard({ permission, children, fallback }: Props) {
  const { can } = usePermission();

  if (!can(permission)) {
    return fallback ? (
      <>{fallback}</>
    ) : (
      <View style={styles.denied}>
        <Text style={styles.icon}>🔒</Text>
        <Text style={styles.title}>Access Denied</Text>
        <Text style={styles.sub}>You don't have permission to view this section.</Text>
      </View>
    );
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  denied: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40, gap: 12 },
  icon: { fontSize: 48 },
  title: { fontSize: 20, fontWeight: '700', color: '#111827' },
  sub: { fontSize: 14, color: '#6b7280', textAlign: 'center' },
});
