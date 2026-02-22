import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSyncStore } from '@/store/syncStore';
import { useShiftStore } from '@/store/shiftStore';
import { SyncEngine } from './engine';
import { useNetInfo } from '@/hooks/useNetInfo';
import { format } from 'date-fns';

export function SyncScreen() {
  const { status, pendingCount, lastSyncAt, lastSeq, errorMessage } =
    useSyncStore();
  const { activeBranchId } = useShiftStore();
  const { isConnected } = useNetInfo();
  const [isSyncing, setIsSyncing] = useState(false);

  const handleSync = useCallback(async () => {
    if (!activeBranchId || !isConnected) return;
    setIsSyncing(true);
    try {
      const result = await SyncEngine.sync(activeBranchId);
      Alert.alert(
        'Sync Complete',
        `Accepted: ${result.accepted} · Duplicates: ${result.duplicate} · Failed: ${result.failed} · Pulled: ${result.pulled}`,
      );
    } catch (e) {
      Alert.alert('Sync Failed', (e as Error).message);
    } finally {
      setIsSyncing(false);
    }
  }, [activeBranchId, isConnected]);

  const handleBootstrap = useCallback(async () => {
    if (!activeBranchId || !isConnected) return;
    Alert.alert(
      'Force Re-bootstrap',
      'This will re-download all products, stock, and settings. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Bootstrap',
          onPress: async () => {
            setIsSyncing(true);
            try {
              await SyncEngine.bootstrap(activeBranchId, true /* force */);
              Alert.alert('✅ Bootstrap complete', 'Local data refreshed from server.');
            } catch (e) {
              Alert.alert('Bootstrap Failed', (e as Error).message);
            } finally {
              setIsSyncing(false);
            }
          },
        },
      ],
    );
  }, [activeBranchId, isConnected]);

  const statusColor: Record<string, string> = {
    idle: '#16a34a',
    syncing: '#1a56db',
    error: '#dc2626',
    offline: '#f59e0b',
  };

  const resolvedColor = statusColor[status] ?? '#6b7280';
  const canSync = isConnected && !!activeBranchId && !isSyncing;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Sync Engine</Text>
        <View
          style={[styles.statusPill, { backgroundColor: resolvedColor + '20' }]}
        >
          <View
            style={[styles.statusDot, { backgroundColor: resolvedColor }]}
          />
          <Text style={[styles.statusLabel, { color: resolvedColor }]}>
            {status === 'idle' ? 'Synced' : status.toUpperCase()}
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Connection */}
        <View style={styles.card}>
          <View style={styles.cardRow}>
            <Text style={styles.cardLabel}>Connection</Text>
            <View
              style={[
                styles.connBadge,
                { backgroundColor: isConnected ? '#dcfce7' : '#fee2e2' },
              ]}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '700',
                  color: isConnected ? '#16a34a' : '#dc2626',
                }}
              >
                {isConnected ? 'ONLINE' : 'OFFLINE'}
              </Text>
            </View>
          </View>
          {!activeBranchId && (
            <Text style={styles.warningText}>
              ⚠️ No branch selected — open a shift to enable sync
            </Text>
          )}
        </View>

        {/* Stats */}
        <View style={styles.statsGrid}>
          <StatCard
            label="Pending Events"
            value={String(pendingCount)}
            highlight={pendingCount > 0}
          />
          <StatCard
            label="Server Seq"
            value={lastSeq != null ? String(lastSeq) : '—'}
          />
        </View>

        {/* Last sync */}
        {lastSyncAt != null && (
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Last Successful Sync</Text>
            <Text style={styles.lastSyncValue}>
              {format(new Date(lastSyncAt), 'MMM d, yyyy · HH:mm:ss')}
            </Text>
          </View>
        )}

        {/* Error */}
        {status === 'error' && errorMessage && (
          <View style={styles.errorCard}>
            <Text style={styles.errorTitle}>Sync Error</Text>
            <Text style={styles.errorMessage}>{errorMessage}</Text>
          </View>
        )}

        {/* Actions */}
        <TouchableOpacity
          style={[styles.primaryBtn, !canSync && styles.btnDisabled]}
          onPress={handleSync}
          disabled={!canSync}
        >
          {isSyncing ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.primaryBtnText}>
              {pendingCount > 0 ? `Push ${pendingCount} events + Pull` : 'Pull Latest Data'}
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.secondaryBtn, !canSync && styles.btnDisabled]}
          onPress={handleBootstrap}
          disabled={!canSync}
        >
          <Text style={styles.secondaryBtnText}>Re-bootstrap (force full refresh)</Text>
        </TouchableOpacity>

        {/* How it works */}
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>How Sync Works</Text>
          <InfoRow icon="1️⃣" text="Orders/stock created offline are queued locally (MMKV)" />
          <InfoRow icon="2️⃣" text="On sync, pending events are pushed to the server with idempotency keys" />
          <InfoRow icon="3️⃣" text="Server returns accepted / duplicate / error per event" />
          <InfoRow icon="4️⃣" text="New server events are pulled and applied to local stock snapshot" />
          <InfoRow icon="5️⃣" text="Failed events are retried up to 5 times, then dead-lettered" />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function StatCard({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <View
      style={[
        styles.statCard,
        highlight && { borderColor: '#f59e0b', backgroundColor: '#fffbeb' },
      ]}
    >
      <Text style={[styles.statValue, highlight && { color: '#d97706' }]}>
        {value}
      </Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function InfoRow({ icon, text }: { icon: string; text: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoIcon}>{icon}</Text>
      <Text style={styles.infoText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  title: { fontSize: 22, fontWeight: '800', color: '#111827' },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusLabel: { fontSize: 11, fontWeight: '700' },
  scroll: { padding: 16, gap: 14 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardLabel: { fontSize: 12, color: '#9ca3af', fontWeight: '600', textTransform: 'uppercase' },
  connBadge: { borderRadius: 6, paddingHorizontal: 10, paddingVertical: 3 },
  warningText: { fontSize: 13, color: '#d97706' },
  statsGrid: { flexDirection: 'row', gap: 10 },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  statValue: { fontSize: 26, fontWeight: '800', color: '#111827' },
  statLabel: { fontSize: 11, color: '#9ca3af', textAlign: 'center' },
  lastSyncValue: { fontSize: 15, fontWeight: '600', color: '#111827' },
  errorCard: {
    backgroundColor: '#fef2f2',
    borderRadius: 12,
    padding: 14,
    gap: 4,
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  errorTitle: { fontSize: 13, fontWeight: '700', color: '#dc2626' },
  errorMessage: { fontSize: 13, color: '#dc2626' },
  primaryBtn: {
    height: 52,
    backgroundColor: '#1a56db',
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  secondaryBtn: {
    height: 44,
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  secondaryBtnText: { color: '#374151', fontSize: 13, fontWeight: '600' },
  btnDisabled: { opacity: 0.45 },
  infoCard: {
    backgroundColor: '#eff6ff',
    borderRadius: 12,
    padding: 14,
    gap: 8,
  },
  infoTitle: { fontSize: 13, fontWeight: '700', color: '#1e40af', marginBottom: 4 },
  infoRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  infoIcon: { fontSize: 13 },
  infoText: { flex: 1, fontSize: 12, color: '#3730a3', lineHeight: 18 },
});
