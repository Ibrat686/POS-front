import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, ActivityIndicator, Alert, TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSubscription, usePlans, useAIUsage, useUpdateSubscription } from '../hooks/useBilling';

const STATUS_COLOR: Record<string, string> = {
  active: '#16a34a',
  trialing: '#1a56db',
  past_due: '#f59e0b',
  cancelled: '#dc2626',
};

export function BillingScreen() {
  const subscription = useSubscription();
  const plans = usePlans();
  const aiUsage = useAIUsage();
  const updatePlan = useUpdateSubscription();

  const sub = subscription.data;
  const aiData = aiUsage.data;

  const handleUpgrade = (planId: string) => {
    Alert.alert(
      'Change Plan',
      `Switch to ${planId} plan?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: () =>
            updatePlan.mutate(planId, {
              onSuccess: () => Alert.alert('✅ Plan updated'),
              onError: (e) => Alert.alert('Failed', (e as Error).message),
            }),
        },
      ],
    );
  };

  if (subscription.isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator size="large" color="#1a56db" style={styles.loading} />
      </SafeAreaView>
    );
  }

  const aiPct = aiData
    ? Math.min((aiData.currentMonthUsd / aiData.monthlyCapUsd) * 100, 100)
    : 0;
  const aiNearLimit = aiPct >= 80;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Billing</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Subscription status */}
        {sub && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Subscription</Text>
            <View style={styles.planRow}>
              <Text style={styles.planName}>{sub.plan.toUpperCase()} Plan</Text>
              <View style={[styles.statusBadge, { backgroundColor: (STATUS_COLOR[sub.status] ?? '#6b7280') + '20' }]}>
                <Text style={[styles.statusText, { color: STATUS_COLOR[sub.status] ?? '#6b7280' }]}>
                  {sub.status.replace('_', ' ').toUpperCase()}
                </Text>
              </View>
            </View>

            {sub.status !== 'active' && sub.status !== 'trialing' && (
              <View style={styles.warningBox}>
                <Text style={styles.warningText}>
                  ⚠️ Your subscription is not active. Some features may be unavailable.
                </Text>
              </View>
            )}
          </View>
        )}

        {/* AI Budget */}
        {aiData && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>AI Token Budget</Text>
            <Text style={styles.aiMonth}>Month: {aiData.month}</Text>
            <View style={styles.progressBg}>
              <View style={[styles.progressBar, { width: `${aiPct}%` as any, backgroundColor: aiNearLimit ? '#f59e0b' : '#1a56db' }]} />
            </View>
            <View style={styles.aiRow}>
              <Text style={styles.aiUsed}>${aiData.currentMonthUsd.toFixed(2)} used</Text>
              <Text style={styles.aiCap}>Cap: ${aiData.monthlyCapUsd.toFixed(2)}</Text>
            </View>
            {aiNearLimit && (
              <View style={styles.warningBox}>
                <Text style={styles.warningText}>
                  ⚠️ AI usage is at {aiPct.toFixed(0)}% of monthly cap.
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Plans */}
        <Text style={styles.sectionTitle}>Available Plans</Text>
        {(plans.data ?? []).map(plan => (
          <View key={plan.id} style={[styles.planCard, sub?.plan === plan.id && styles.planCardActive]}>
            <View style={styles.planHeader}>
              <Text style={styles.planCardName}>{plan.name}</Text>
              <Text style={styles.planPrice}>
                {plan.priceUsd === 0 ? 'Free' : `$${plan.priceUsd}/mo`}
              </Text>
            </View>
            <View style={styles.planLimits}>
              <LimitRow label="Branches" value={plan.maxBranches === -1 ? 'Unlimited' : String(plan.maxBranches)} />
              <LimitRow label="Users" value={plan.maxUsers === -1 ? 'Unlimited' : String(plan.maxUsers)} />
              <LimitRow label="Orders/mo" value={plan.maxOrders === -1 ? 'Unlimited' : String(plan.maxOrders)} />
            </View>
            {sub?.plan !== plan.id && (
              <TouchableOpacity
                style={styles.upgradeBtn}
                onPress={() => handleUpgrade(plan.id)}
                disabled={updatePlan.isPending}
              >
                <Text style={styles.upgradeBtnText}>
                  {plan.priceUsd > (plans.data?.find(p => p.id === sub?.plan)?.priceUsd ?? 0)
                    ? 'Upgrade'
                    : 'Downgrade'}
                </Text>
              </TouchableOpacity>
            )}
            {sub?.plan === plan.id && (
              <View style={styles.currentBadge}>
                <Text style={styles.currentBadgeText}>✓ Current Plan</Text>
              </View>
            )}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

function LimitRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.limitRow}>
      <Text style={styles.limitLabel}>{label}</Text>
      <Text style={styles.limitValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  loading: { marginTop: 60 },
  header: { padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  title: { fontSize: 22, fontWeight: '800', color: '#111827' },
  scroll: { padding: 16, gap: 16 },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 16, gap: 10, borderWidth: 1, borderColor: '#e5e7eb' },
  cardTitle: { fontSize: 14, fontWeight: '700', color: '#374151' },
  planRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  planName: { fontSize: 22, fontWeight: '800', color: '#111827' },
  statusBadge: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  statusText: { fontSize: 12, fontWeight: '700' },
  warningBox: { backgroundColor: '#fffbeb', borderRadius: 8, padding: 10, borderWidth: 1, borderColor: '#fde68a' },
  warningText: { fontSize: 13, color: '#92400e' },
  aiMonth: { fontSize: 12, color: '#6b7280' },
  progressBg: { height: 8, backgroundColor: '#e5e7eb', borderRadius: 4, overflow: 'hidden' },
  progressBar: { height: 8, borderRadius: 4 },
  aiRow: { flexDirection: 'row', justifyContent: 'space-between' },
  aiUsed: { fontSize: 13, fontWeight: '600', color: '#111827' },
  aiCap: { fontSize: 13, color: '#6b7280' },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#111827' },
  planCard: { backgroundColor: '#fff', borderRadius: 14, padding: 16, gap: 12, borderWidth: 1, borderColor: '#e5e7eb' },
  planCardActive: { borderColor: '#1a56db', borderWidth: 2 },
  planHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  planCardName: { fontSize: 18, fontWeight: '700', color: '#111827' },
  planPrice: { fontSize: 18, fontWeight: '700', color: '#1a56db' },
  planLimits: { gap: 6 },
  limitRow: { flexDirection: 'row', justifyContent: 'space-between' },
  limitLabel: { fontSize: 13, color: '#6b7280' },
  limitValue: { fontSize: 13, fontWeight: '600', color: '#111827' },
  upgradeBtn: { height: 42, backgroundColor: '#1a56db', borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  upgradeBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  currentBadge: { height: 42, backgroundColor: '#f0fdf4', borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  currentBadgeText: { color: '#16a34a', fontSize: 14, fontWeight: '700' },
});
