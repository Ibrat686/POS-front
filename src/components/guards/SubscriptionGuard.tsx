import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useSubscription } from '@/billing/hooks/useBilling';

interface Props {
  children: React.ReactNode;
  onGoToBilling?: () => void;
}

export function SubscriptionGuard({ children, onGoToBilling }: Props) {
  const { data: sub, isLoading } = useSubscription();

  // Allow rendering while loading (don't block UI)
  if (isLoading) return <>{children}</>;

  if (!sub || (sub.status !== 'active' && sub.status !== 'trialing')) {
    return (
      <View style={styles.blocked}>
        <Text style={styles.icon}>💳</Text>
        <Text style={styles.title}>Subscription Required</Text>
        <Text style={styles.sub}>
          Your subscription is {sub?.status ?? 'inactive'}. Please update your billing to continue.
        </Text>
        {onGoToBilling && (
          <TouchableOpacity style={styles.btn} onPress={onGoToBilling}>
            <Text style={styles.btnText}>Go to Billing</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  blocked: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40, gap: 14 },
  icon: { fontSize: 52 },
  title: { fontSize: 20, fontWeight: '700', color: '#111827' },
  sub: { fontSize: 14, color: '#6b7280', textAlign: 'center' },
  btn: { backgroundColor: '#1a56db', borderRadius: 10, paddingHorizontal: 24, paddingVertical: 12 },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
