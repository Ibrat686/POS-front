import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  ActivityIndicator, RefreshControl, TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { format, formatDistanceToNow } from 'date-fns';
import { useDashboardOverview, useSalesByBranch } from '../hooks/useDashboard';
import { useShiftStore } from '@/store/shiftStore';

export function ManagerDashboardScreen() {
  const overview = useDashboardOverview();
  const byBranch = useSalesByBranch();
  const { activeShift } = useShiftStore();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([overview.refetch(), byBranch.refetch()]);
    setRefreshing(false);
  };

  const data = overview.data;
  const isLoading = overview.isLoading;

  const shiftDuration = activeShift
    ? formatDistanceToNow(new Date(activeShift.openedAt), { addSuffix: false })
    : null;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Manager Dashboard</Text>
          <Text style={styles.subtitle}>
            {data
              ? `${data.period.from} → ${data.period.to}`
              : 'Loading analytics...'}
          </Text>
        </View>
        {data && (
          <View style={styles.freshBadge}>
            <Text style={styles.freshText}>
              {format(new Date(), 'HH:mm')}
            </Text>
          </View>
        )}
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        {/* Active shift summary */}
        {activeShift ? (
          <View style={styles.shiftCard}>
            <View style={styles.shiftHeaderRow}>
              <Text style={styles.shiftTitle}>My Active Shift</Text>
              <View style={styles.openBadge}>
                <Text style={styles.openBadgeText}>OPEN · {shiftDuration}</Text>
              </View>
            </View>
            <View style={styles.shiftStats}>
              <ShiftStat
                label="Orders"
                value={String(activeShift.orderCount)}
                color="#1a56db"
              />
              <ShiftStat
                label="Sales"
                value={`$${activeShift.totalSales.toFixed(2)}`}
                color="#16a34a"
              />
              <ShiftStat
                label="Opening Cash"
                value={`$${activeShift.openingCash.toFixed(2)}`}
                color="#7c3aed"
              />
            </View>
          </View>
        ) : (
          <View style={styles.noShiftCard}>
            <Text style={styles.noShiftText}>
              ⏱ No active shift — open one from the Shift tab
            </Text>
          </View>
        )}

        {/* Analytics KPIs */}
        {isLoading ? (
          <ActivityIndicator size="large" color="#1a56db" style={styles.loading} />
        ) : data ? (
          <>
            <View style={styles.kpiGrid}>
              <KPICard
                label="Net Revenue"
                value={`$${data.netRevenue.toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
                icon="💰"
                color="#16a34a"
              />
              <KPICard
                label="Orders"
                value={String(data.totals.orderCount)}
                icon="🧾"
                color="#1a56db"
              />
              <KPICard
                label="Refunds"
                value={String(data.totals.refundCount)}
                icon="↩️"
                color="#dc2626"
              />
              <KPICard
                label="Avg Order"
                value={
                  data.totals.orderCount > 0
                    ? `$${(data.netRevenue / data.totals.orderCount).toFixed(2)}`
                    : '$0'
                }
                icon="📊"
                color="#7c3aed"
              />
            </View>

            {/* Revenue trend */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Daily Revenue (last 7 days)</Text>
              <View style={styles.barsContainer}>
                {data.summariesByDay.slice(-7).map((day, i) => {
                  const maxRev = Math.max(
                    ...data.summariesByDay.slice(-7).map(d => d.revenue),
                    1,
                  );
                  const barH = Math.max((day.revenue / maxRev) * 100, 4);
                  return (
                    <View key={i} style={styles.barWrapper}>
                      <Text style={styles.barValue}>
                        {day.revenue >= 1000
                          ? `$${(day.revenue / 1000).toFixed(1)}k`
                          : `$${day.revenue.toFixed(0)}`}
                      </Text>
                      <View style={[styles.bar, { height: barH }]} />
                      <Text style={styles.barLabel}>
                        {format(new Date(day.date), 'dd')}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>

            {/* Branch breakdown */}
            {(byBranch.data ?? []).length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Revenue by Branch</Text>
                {(byBranch.data ?? []).map(b => (
                  <View key={b._id} style={styles.branchRow}>
                    <Text style={styles.branchName}>{b._id}</Text>
                    <View style={styles.branchRight}>
                      <Text style={styles.branchRevenue}>
                        ${b.totalRevenue.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </Text>
                      <Text style={styles.branchOrders}>{b.totalOrders} orders</Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </>
        ) : (
          <View style={styles.error}>
            <Text style={styles.errorText}>Failed to load analytics</Text>
            <TouchableOpacity
              onPress={() => overview.refetch()}
              style={styles.retryBtn}
            >
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function KPICard({
  label, value, icon, color,
}: {
  label: string;
  value: string;
  icon: string;
  color: string;
}) {
  return (
    <View style={[styles.kpiCard, { borderLeftColor: color, borderLeftWidth: 4 }]}>
      <Text style={styles.kpiIcon}>{icon}</Text>
      <Text style={[styles.kpiValue, { color }]}>{value}</Text>
      <Text style={styles.kpiLabel}>{label}</Text>
    </View>
  );
}

function ShiftStat({
  label, value, color,
}: {
  label: string;
  value: string;
  color: string;
}) {
  return (
    <View style={styles.shiftStat}>
      <Text style={[styles.shiftStatValue, { color }]}>{value}</Text>
      <Text style={styles.shiftStatLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
    padding: 16, backgroundColor: '#fff',
    borderBottomWidth: 1, borderBottomColor: '#e5e7eb',
  },
  title: { fontSize: 22, fontWeight: '800', color: '#111827' },
  subtitle: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  freshBadge: {
    backgroundColor: '#f0fdf4', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4,
  },
  freshText: { fontSize: 11, color: '#16a34a', fontWeight: '600' },

  scroll: { padding: 16, gap: 16 },
  loading: { marginTop: 40 },

  // Shift card
  shiftCard: {
    backgroundColor: '#fff', borderRadius: 14, padding: 16,
    borderWidth: 1, borderColor: '#e5e7eb', gap: 12,
  },
  shiftHeaderRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  shiftTitle: { fontSize: 14, fontWeight: '700', color: '#111827' },
  openBadge: {
    backgroundColor: '#dcfce7', borderRadius: 6,
    paddingHorizontal: 8, paddingVertical: 3,
  },
  openBadgeText: { fontSize: 11, fontWeight: '600', color: '#16a34a' },
  shiftStats: { flexDirection: 'row', gap: 8 },
  shiftStat: { flex: 1, alignItems: 'center', gap: 2 },
  shiftStatValue: { fontSize: 16, fontWeight: '800' },
  shiftStatLabel: { fontSize: 10, color: '#6b7280' },

  noShiftCard: {
    backgroundColor: '#fef3c7', borderRadius: 12, padding: 14,
    alignItems: 'center',
  },
  noShiftText: { fontSize: 13, color: '#92400e', fontWeight: '600' },

  // KPI
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: {
    width: '47%', backgroundColor: '#fff', borderRadius: 12,
    padding: 14, gap: 4, borderWidth: 1, borderColor: '#e5e7eb',
  },
  kpiIcon: { fontSize: 20 },
  kpiValue: { fontSize: 20, fontWeight: '800' },
  kpiLabel: { fontSize: 11, color: '#6b7280' },

  // Charts / Sections
  section: {
    backgroundColor: '#fff', borderRadius: 14, padding: 16,
    gap: 12, borderWidth: 1, borderColor: '#e5e7eb',
  },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: '#111827' },
  barsContainer: { flexDirection: 'row', alignItems: 'flex-end', gap: 4, height: 130 },
  barWrapper: { flex: 1, alignItems: 'center', gap: 4 },
  barValue: { fontSize: 8, color: '#6b7280' },
  bar: { width: '100%', backgroundColor: '#1a56db', borderRadius: 4 },
  barLabel: { fontSize: 9, color: '#9ca3af' },

  branchRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f3f4f6',
  },
  branchName: { fontSize: 13, color: '#374151', fontWeight: '600' },
  branchRight: { alignItems: 'flex-end', gap: 2 },
  branchRevenue: { fontSize: 14, fontWeight: '700', color: '#111827' },
  branchOrders: { fontSize: 11, color: '#9ca3af' },

  error: { padding: 40, alignItems: 'center', gap: 12 },
  errorText: { color: '#6b7280', fontSize: 14 },
  retryBtn: {
    backgroundColor: '#eff6ff', borderRadius: 8,
    paddingHorizontal: 16, paddingVertical: 8,
  },
  retryText: { color: '#1a56db', fontWeight: '600' },
});
