import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/auth/hooks/useAuth';
import { useShiftStore } from '@/store/shiftStore';
import { usePermission } from '@/hooks/usePermission';
import { useSyncStore } from '@/store/syncStore';
import { SyncEngine } from '@/sync/engine';
import { BACKEND_TO_APP_ROLE } from '@/types/domain';

export function SettingsScreen() {
  const { user, logout } = useAuth();
  const { activeBranchId, activeRegisterId } = useShiftStore();
  const { role: rawRole } = usePermission();
  const { deviceId } = useSyncStore();

  const [resolvedDeviceId] = useState(() => deviceId ?? SyncEngine.getDeviceId());

  const appRole =
    rawRole && rawRole in BACKEND_TO_APP_ROLE
      ? BACKEND_TO_APP_ROLE[rawRole as keyof typeof BACKEND_TO_APP_ROLE]
      : rawRole;

  const handleLogout = () => {
    Alert.alert(
      'Confirm Logout',
      'You will be logged out. Any un-synced events will be preserved.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Logout', style: 'destructive', onPress: logout },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Settings</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Profile */}
        <SectionCard title="Profile">
          <InfoRow label="Name" value={user?.name || '—'} />
          <InfoRow label="Email" value={user?.email || '—'} />
          <InfoRow label="Role" value={appRole ?? '—'} />
          <InfoRow
            label="User ID"
            value={
              user?.id ? user.id.slice(0, 8) + '...' : '—'
            }
          />
        </SectionCard>

        {/* Tenant */}
        <SectionCard title="Tenant">
          <InfoRow
            label="Tenant ID"
            value={user?.tenantId ? user.tenantId.slice(0, 10) + '...' : '—'}
          />
        </SectionCard>

        {/* Branch */}
        <SectionCard title="Active Session">
          <InfoRow
            label="Branch ID"
            value={
              activeBranchId ? activeBranchId.slice(0, 10) + '...' : 'Not selected'
            }
          />
          <InfoRow
            label="Register ID"
            value={
              activeRegisterId
                ? activeRegisterId.slice(0, 10) + '...'
                : 'None'
            }
          />
        </SectionCard>

        {/* Device */}
        <SectionCard title="Device">
          <InfoRow
            label="Device ID"
            value={resolvedDeviceId.slice(0, 16) + '...'}
          />
          <InfoRow
            label="App Version"
            value="1.0.0"
          />
          <InfoRow
            label="Environment"
            value={process.env.EXPO_PUBLIC_APP_ENV ?? 'development'}
          />
          <InfoRow
            label="API URL"
            value={
              (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000').replace(
                'http://',
                '',
              )
            }
          />
        </SectionCard>

        {/* Logout */}
        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={handleLogout}
          activeOpacity={0.85}
        >
          <Text style={styles.logoutBtnText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

function SectionCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{title}</Text>
      {children}
    </View>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  header: {
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  title: { fontSize: 22, fontWeight: '800', color: '#111827' },
  scroll: { padding: 16, gap: 14 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  cardTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#9ca3af',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  infoLabel: { fontSize: 14, color: '#6b7280' },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    maxWidth: '60%',
    textAlign: 'right',
  },
  logoutBtn: {
    height: 52,
    backgroundColor: '#fee2e2',
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  logoutBtnText: { color: '#dc2626', fontSize: 16, fontWeight: '700' },
});
