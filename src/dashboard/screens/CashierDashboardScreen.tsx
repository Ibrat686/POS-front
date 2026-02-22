import React from 'react';
import {
  View, Text, StyleSheet, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { formatDistanceToNow, format } from 'date-fns';
import { useShiftStore } from '@/store/shiftStore';
import { useAuth } from '@/auth/hooks/useAuth';

export function CashierDashboardScreen() {
  const { activeShift, activeBranchId } = useShiftStore();
  const { user } = useAuth();

  const shiftDuration = activeShift
    ? formatDistanceToNow(new Date(activeShift.openedAt), { addSuffix: false })
    : null;

  const shiftOpenedAt = activeShift
    ? format(new Date(activeShift.openedAt), 'HH:mm')
    : null;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>My Dashboard</Text>
          <Text style={styles.subtitle}>
            Welcome, {user?.name ?? 'Cashier'}
          </Text>
        </View>
        <View style={styles.roleBadge}>
          <Text style={styles.roleBadgeText}>CASHIER</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {activeShift ? (
          <View style={styles.shiftCard}>
            <View style={styles.shiftHeaderRow}>
              <Text style={styles.shiftTitle}>Active Shift</Text>
              <View style={styles.openBadge}>
                <Text style={styles.openBadgeText}>OPEN</Text>
              </View>
            </View>

            <View style={styles.shiftMeta}>
              <MetaRow label="Opened at" value={shiftOpenedAt ?? '—'} />
              <MetaRow label="Duration" value={shiftDuration ?? '—'} />
              <MetaRow
                label="Opening Cash"
                value={`$${activeShift.openingCash.toFixed(2)}`}
              />
              {activeBranchId && (
                <MetaRow label="Branch" value={activeBranchId} />
              )}
            </View>

            <View style={styles.divider} />

            <View style={styles.statsRow}>
              <StatBox
                label="Orders"
                value={String(activeShift.orderCount)}
                color="#1a56db"
                icon="🧾"
              />
              <StatBox
                label="Total Sales"
                value={`$${activeShift.totalSales.toFixed(2)}`}
                color="#16a34a"
                icon="💰"
              />
            </View>
          </View>
        ) : (
          <View style={styles.noShiftCard}>
            <Text style={styles.noShiftIcon}>⏱</Text>
            <Text style={styles.noShiftTitle}>No Active Shift</Text>
            <Text style={styles.noShiftSub}>
              Go to the Shift tab to open your shift and start selling.
            </Text>
          </View>
        )}

        <View style={styles.tipsCard}>
          <Text style={styles.tipsTitle}>Quick Tips</Text>
          <View style={styles.tip}>
            <Text style={styles.tipBullet}>🛒</Text>
            <Text style={styles.tipText}>
              Tap products on the POS tab to add them to the cart.
            </Text>
          </View>
          <View style={styles.tip}>
            <Text style={styles.tipBullet}>💳</Text>
            <Text style={styles.tipText}>
              Tap the cart button to choose a payment method and complete the sale.
            </Text>
          </View>
          <View style={styles.tip}>
            <Text style={styles.tipBullet}>📶</Text>
            <Text style={styles.tipText}>
              Orders created offline will sync automatically when connection is restored.
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metaRow}>
      <Text style={styles.metaLabel}>{label}</Text>
      <Text style={styles.metaValue}>{value}</Text>
    </View>
  );
}

function StatBox({
  label, value, color, icon,
}: {
  label: string;
  value: string;
  color: string;
  icon: string;
}) {
  return (
    <View style={[styles.statBox, { borderTopColor: color }]}>
      <Text style={styles.statIcon}>{icon}</Text>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 16, backgroundColor: '#fff',
    borderBottomWidth: 1, borderBottomColor: '#e5e7eb',
  },
  title: { fontSize: 22, fontWeight: '800', color: '#111827' },
  subtitle: { fontSize: 13, color: '#6b7280', marginTop: 2 },
  roleBadge: {
    backgroundColor: '#eff6ff', borderRadius: 8,
    paddingHorizontal: 10, paddingVertical: 4,
  },
  roleBadgeText: { fontSize: 11, fontWeight: '700', color: '#1a56db' },

  scroll: { padding: 16, gap: 14 },

  // Shift card
  shiftCard: {
    backgroundColor: '#fff', borderRadius: 16,
    padding: 16, borderWidth: 1, borderColor: '#e5e7eb',
    gap: 12,
  },
  shiftHeaderRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  shiftTitle: { fontSize: 16, fontWeight: '700', color: '#111827' },
  openBadge: {
    backgroundColor: '#dcfce7', borderRadius: 6,
    paddingHorizontal: 8, paddingVertical: 2,
  },
  openBadgeText: { fontSize: 11, fontWeight: '700', color: '#16a34a' },
  shiftMeta: { gap: 8 },
  metaRow: {
    flexDirection: 'row', justifyContent: 'space-between',
  },
  metaLabel: { fontSize: 13, color: '#6b7280' },
  metaValue: { fontSize: 13, fontWeight: '600', color: '#111827' },
  divider: { height: 1, backgroundColor: '#f3f4f6' },
  statsRow: { flexDirection: 'row', gap: 12 },
  statBox: {
    flex: 1, backgroundColor: '#f9fafb', borderRadius: 12,
    padding: 14, alignItems: 'center', gap: 4,
    borderTopWidth: 3,
  },
  statIcon: { fontSize: 20 },
  statValue: { fontSize: 22, fontWeight: '800' },
  statLabel: { fontSize: 11, color: '#6b7280' },

  // No shift
  noShiftCard: {
    backgroundColor: '#fff', borderRadius: 16, padding: 32,
    alignItems: 'center', gap: 10,
    borderWidth: 1, borderColor: '#e5e7eb',
  },
  noShiftIcon: { fontSize: 40 },
  noShiftTitle: { fontSize: 17, fontWeight: '700', color: '#374151' },
  noShiftSub: { fontSize: 13, color: '#6b7280', textAlign: 'center' },

  // Tips
  tipsCard: {
    backgroundColor: '#fff', borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: '#e5e7eb', gap: 10,
  },
  tipsTitle: { fontSize: 14, fontWeight: '700', color: '#111827' },
  tip: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  tipBullet: { fontSize: 16 },
  tipText: { fontSize: 12, color: '#6b7280', flex: 1 },
});
