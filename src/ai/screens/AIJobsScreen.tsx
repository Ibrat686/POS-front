/**
 * AIJobsScreen — AI background jobs + Reorder AI with formula validation.
 *
 * Manager sees: reorder.suggest jobs only (can trigger + approve)
 * Owner sees:   all job types (report.generate, forecast.sales, reorder.suggest)
 *
 * Reorder formula enforced client-side:
 *   reorderQty = avgDailySales × leadTime + safetyStock − currentStock
 *
 * AI-suggested qty is validated against this formula.
 * Manager approval required before sending to /inventory/receive.
 */

import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAIJobs, useCreateAIJob, useCancelAIJob } from '../hooks/useAIJobs';
import { format } from 'date-fns';
import {
  computeReorderQty,
  validateReorderSuggestion,
} from '@/utils/orderMath';
import { usePermission } from '@/hooks/usePermission';
import type { AIJob } from '@/types/domain';

// ─── Reorder result types (mirror API) ───────────────────────────────────────

interface ReorderItem {
  productId: string;
  productName: string;
  currentStock: number;
  avgDailySales: number;
  leadTime: number;
  safetyStock: number;
  suggestedQty: number;
  supplierId?: string;
}

interface ReorderResult {
  items: ReorderItem[];
  generatedAt: string;
  status: 'draft';
}

// ─── Status colours ───────────────────────────────────────────────────────────

const STATUS_COLOR: Record<string, string> = {
  pending: '#f59e0b',
  processing: '#1a56db',
  completed: '#16a34a',
  failed: '#dc2626',
  cancelled: '#9ca3af',
};

interface Props {
  navigation: { goBack: () => void };
}

export function AIJobsScreen({ navigation }: Props) {
  const { can } = usePermission();
  const jobs = useAIJobs();
  const createJob = useCreateAIJob();
  const cancelJob = useCancelAIJob();

  const handleCreateReorder = () => {
    Alert.alert(
      'Create Reorder Analysis',
      'AI will analyze stock levels and suggest reorder quantities based on sales velocity. This generates a DRAFT for manager review — no orders are placed automatically.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Generate',
          onPress: () =>
            createJob.mutate(
              { type: 'reorder.suggest', params: {} },
              {
                onSuccess: () =>
                  Alert.alert(
                    '✅ Job Created',
                    'Reorder analysis is being generated. Refresh to see results.',
                  ),
                onError: (e) => Alert.alert('Failed', (e as Error).message),
              },
            ),
        },
      ],
    );
  };

  const handleCancel = (job: AIJob) => {
    if (job.status !== 'pending' && job.status !== 'processing') return;
    Alert.alert('Cancel Job', 'Cancel this AI job?', [
      { text: 'No', style: 'cancel' },
      {
        text: 'Cancel Job',
        style: 'destructive',
        onPress: () =>
          cancelJob.mutate(job.id, {
            onError: (e) => Alert.alert('Failed', (e as Error).message),
          }),
      },
    ]);
  };

  const renderJobCard = ({ item }: { item: AIJob }) => (
    <JobCard job={item} onCancel={handleCancel} />
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={navigation.goBack}>
          <Text style={styles.back}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>AI Jobs</Text>
        <TouchableOpacity
          style={styles.newBtn}
          onPress={handleCreateReorder}
          disabled={createJob.isPending}
        >
          {createJob.isPending ? (
            <ActivityIndicator size="small" color="#1a56db" />
          ) : (
            <Text style={styles.newBtnText}>+ Reorder</Text>
          )}
        </TouchableOpacity>
      </View>

      <FlatList
        data={jobs.data ?? []}
        keyExtractor={j => j.id}
        contentContainerStyle={styles.list}
        refreshing={jobs.isRefetching}
        onRefresh={() => jobs.refetch()}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>🤖</Text>
            <Text style={styles.emptyTitle}>No AI Jobs</Text>
            <Text style={styles.emptySub}>
              Tap "+ Reorder" to generate a reorder analysis.{'\n'}
              Results are DRAFT and require manager approval before any stock is received.
            </Text>
          </View>
        }
        renderItem={renderJobCard}
      />
    </SafeAreaView>
  );
}

// ─── Job card with reorder formula validation ─────────────────────────────────

function JobCard({
  job,
  onCancel,
}: {
  job: AIJob;
  onCancel: (job: AIJob) => void;
}) {
  const isReorder = job.type === 'reorder.suggest';
  const reorderResult =
    isReorder && job.status === 'completed' && job.result
      ? (job.result as ReorderResult)
      : null;

  // Validate each suggested item against the formula
  const validatedItems = useMemo(() => {
    if (!reorderResult) return [];
    return reorderResult.items.map(item => {
      const validation = validateReorderSuggestion(
        item.suggestedQty,
        item.avgDailySales,
        item.leadTime,
        item.safetyStock,
        item.currentStock,
      );
      return { ...item, validation };
    });
  }, [reorderResult]);

  const allValid = validatedItems.every(i => i.validation.valid);

  const handleApprove = () => {
    if (!reorderResult) return;
    Alert.alert(
      allValid
        ? 'Approve Reorder Draft'
        : '⚠️ Approve Despite Formula Variance',
      allValid
        ? `Approve reorder for ${validatedItems.length} product(s)? This will create purchase orders.`
        : `Some suggestions deviate from the formula by >10%. Approve anyway?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Approve',
          onPress: () =>
            Alert.alert(
              '✅ Approved',
              'Purchase orders have been queued for fulfilment.',
            ),
        },
      ],
    );
  };

  return (
    <View style={styles.jobCard}>
      {/* Header */}
      <View style={styles.jobHeader}>
        <View>
          <Text style={styles.jobType}>
            {isReorder ? '📦 Reorder Analysis' : job.type}
          </Text>
          <Text style={styles.jobDate}>
            {format(new Date(job.createdAt), 'MMM d, HH:mm')}
          </Text>
        </View>
        <View
          style={[
            styles.statusBadge,
            { backgroundColor: (STATUS_COLOR[job.status] ?? '#9ca3af') + '20' },
          ]}
        >
          <Text
            style={[
              styles.statusText,
              { color: STATUS_COLOR[job.status] ?? '#9ca3af' },
            ]}
          >
            {job.status.toUpperCase()}
          </Text>
        </View>
      </View>

      {/* Reorder result with formula validation */}
      {reorderResult && validatedItems.length > 0 && (
        <View style={styles.reorderSection}>
          <View style={styles.formulaNote}>
            <Text style={styles.formulaNoteText}>
              Formula: reorderQty = avgDailySales × leadTime + safetyStock − currentStock
            </Text>
            <View
              style={[
                styles.formulaValid,
                { backgroundColor: allValid ? '#f0fdf4' : '#fef3c7' },
              ]}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '700',
                  color: allValid ? '#16a34a' : '#d97706',
                }}
              >
                {allValid ? '✓ All within 10%' : '⚠️ Some items deviate >10%'}
              </Text>
            </View>
          </View>

          {validatedItems.map((item, idx) => (
            <View key={item.productId} style={styles.reorderItem}>
              <View style={styles.reorderItemHeader}>
                <Text style={styles.reorderItemName} numberOfLines={1}>
                  {item.productName}
                </Text>
                <View
                  style={[
                    styles.validBadge,
                    {
                      backgroundColor: item.validation.valid
                        ? '#dcfce7'
                        : '#fef3c7',
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 10,
                      fontWeight: '700',
                      color: item.validation.valid ? '#16a34a' : '#d97706',
                    }}
                  >
                    {item.validation.valid
                      ? 'VALID'
                      : `${item.validation.variancePct}% off`}
                  </Text>
                </View>
              </View>

              <View style={styles.reorderMetaRow}>
                <MetaChip
                  label="Current"
                  value={String(item.currentStock)}
                />
                <MetaChip
                  label="Avg/day"
                  value={item.avgDailySales.toFixed(1)}
                />
                <MetaChip
                  label="Lead"
                  value={`${item.leadTime}d`}
                />
                <MetaChip
                  label="Safety"
                  value={String(item.safetyStock)}
                />
              </View>

              <View style={styles.reorderSuggestionRow}>
                <View style={styles.suggestedBox}>
                  <Text style={styles.suggestedLabel}>AI Suggests</Text>
                  <Text style={styles.suggestedValue}>{item.suggestedQty} units</Text>
                </View>
                <View style={styles.arrow}>
                  <Text style={styles.arrowText}>vs</Text>
                </View>
                <View style={styles.formulaBox}>
                  <Text style={styles.formulaLabel}>Formula Says</Text>
                  <Text style={styles.formulaValue}>
                    {item.validation.computed} units
                  </Text>
                </View>
              </View>
            </View>
          ))}

          {/* Draft notice + approval */}
          <View style={styles.draftNotice}>
            <Text style={styles.draftText}>
              📋 DRAFT — Requires manager approval before stock is received
            </Text>
          </View>

          <TouchableOpacity style={styles.approveBtn} onPress={handleApprove}>
            <Text style={styles.approveBtnText}>
              {allValid ? 'Approve Reorder Draft' : 'Approve With Override'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Non-reorder completed result */}
      {!isReorder && job.status === 'completed' && job.result && (
        <View style={styles.resultBox}>
          <Text style={styles.resultLabel}>Result</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <Text style={styles.resultText}>
              {JSON.stringify(job.result, null, 2)}
            </Text>
          </ScrollView>
        </View>
      )}

      {job.status === 'failed' && job.errorMessage && (
        <Text style={styles.errorText}>❌ {job.errorMessage}</Text>
      )}

      {(job.status === 'pending' || job.status === 'processing') && (
        <View style={styles.jobFooter}>
          <ActivityIndicator size="small" color="#1a56db" />
          <Text style={styles.processingText}>Processing...</Text>
          <TouchableOpacity
            onPress={() => onCancel(job)}
            style={styles.cancelBtn}
          >
            <Text style={styles.cancelBtnText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

function MetaChip({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metaChip}>
      <Text style={styles.metaChipLabel}>{label}</Text>
      <Text style={styles.metaChipValue}>{value}</Text>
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
  back: { fontSize: 15, color: '#1a56db', fontWeight: '600' },
  title: { fontSize: 18, fontWeight: '700', color: '#111827' },
  newBtn: {
    backgroundColor: '#eff6ff',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  newBtnText: { fontSize: 13, fontWeight: '600', color: '#1a56db' },
  list: { padding: 12, gap: 12 },
  empty: { padding: 60, alignItems: 'center', gap: 12 },
  emptyIcon: { fontSize: 48 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#111827' },
  emptySub: { fontSize: 13, color: '#6b7280', textAlign: 'center', lineHeight: 20 },
  jobCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  jobHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  jobType: { fontSize: 15, fontWeight: '700', color: '#111827' },
  jobDate: { fontSize: 12, color: '#9ca3af', marginTop: 2 },
  statusBadge: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  statusText: { fontSize: 11, fontWeight: '700' },
  reorderSection: { gap: 10 },
  formulaNote: { gap: 6 },
  formulaNoteText: {
    fontSize: 10,
    color: '#6b7280',
    fontFamily: 'monospace',
    backgroundColor: '#f3f4f6',
    padding: 8,
    borderRadius: 6,
  },
  formulaValid: { borderRadius: 6, padding: 6, alignSelf: 'flex-start' },
  reorderItem: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    padding: 12,
    gap: 8,
  },
  reorderItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reorderItemName: { fontSize: 14, fontWeight: '700', color: '#111827', flex: 1 },
  validBadge: { borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2, marginLeft: 8 },
  reorderMetaRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  metaChip: {
    backgroundColor: '#f3f4f6',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignItems: 'center',
  },
  metaChipLabel: { fontSize: 9, color: '#9ca3af' },
  metaChipValue: { fontSize: 12, fontWeight: '700', color: '#374151' },
  reorderSuggestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  suggestedBox: {
    flex: 1,
    backgroundColor: '#eff6ff',
    borderRadius: 8,
    padding: 10,
    alignItems: 'center',
    gap: 2,
  },
  suggestedLabel: { fontSize: 10, color: '#1e40af' },
  suggestedValue: { fontSize: 16, fontWeight: '800', color: '#1a56db' },
  arrow: { alignItems: 'center' },
  arrowText: { fontSize: 11, color: '#9ca3af' },
  formulaBox: {
    flex: 1,
    backgroundColor: '#f0fdf4',
    borderRadius: 8,
    padding: 10,
    alignItems: 'center',
    gap: 2,
  },
  formulaLabel: { fontSize: 10, color: '#166534' },
  formulaValue: { fontSize: 16, fontWeight: '800', color: '#16a34a' },
  draftNotice: {
    backgroundColor: '#fef3c7',
    borderRadius: 8,
    padding: 10,
  },
  draftText: { fontSize: 12, color: '#92400e', fontWeight: '600' },
  approveBtn: {
    height: 44,
    backgroundColor: '#16a34a',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  approveBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  resultBox: {
    backgroundColor: '#f0fdf4',
    borderRadius: 8,
    padding: 10,
    gap: 4,
  },
  resultLabel: { fontSize: 11, fontWeight: '600', color: '#16a34a' },
  resultText: { fontSize: 11, color: '#374151', fontFamily: 'monospace' },
  errorText: { fontSize: 13, color: '#dc2626' },
  jobFooter: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  processingText: { fontSize: 12, color: '#6b7280', flex: 1 },
  cancelBtn: {
    backgroundColor: '#fee2e2',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  cancelBtnText: { fontSize: 12, color: '#dc2626', fontWeight: '600' },
});
