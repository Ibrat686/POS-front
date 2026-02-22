import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ActivityIndicator, Alert, ScrollView, FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useOrders, useRefundOrder } from '../hooks/useOrders';
import { useShiftStore } from '@/store/shiftStore';
import { format } from 'date-fns';
import type { Order } from '@/types/domain';

export function RefundScreen() {
  const { activeBranchId } = useShiftStore();
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [reason, setReason] = useState('');

  const orders = useOrders({ branchId: activeBranchId ?? undefined, page: 1 });
  const refundMutation = useRefundOrder();

  const paidOrders = orders.data?.data.filter(o => o.status === 'paid') ?? [];

  const handleRefund = () => {
    if (!selectedOrder) return;
    Alert.alert(
      'Confirm Refund',
      `Refund $${selectedOrder.grandTotal.toFixed(2)} for order #${selectedOrder.id.slice(-6)}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Refund',
          style: 'destructive',
          onPress: () =>
            refundMutation.mutate(
              { orderId: selectedOrder.id, reason },
              {
                onSuccess: () => {
                  Alert.alert('✅ Refunded', 'Order has been refunded successfully.');
                  setSelectedOrder(null);
                  setReason('');
                },
                onError: (e) => Alert.alert('Refund Failed', (e as Error).message),
              },
            ),
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Refunds</Text>
      </View>

      {selectedOrder ? (
        <ScrollView contentContainerStyle={styles.refundForm}>
          <View style={styles.orderCard}>
            <Text style={styles.orderCardTitle}>
              Order #{selectedOrder.id.slice(-6)}
            </Text>
            <Text style={styles.orderCardSub}>
              {format(new Date(selectedOrder.paidAt), 'MMM d, HH:mm')} ·{' '}
              {selectedOrder.items.length} items
            </Text>
            <Text style={styles.orderCardTotal}>
              ${selectedOrder.grandTotal.toFixed(2)}
            </Text>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Reason (optional)</Text>
            <TextInput
              style={styles.textarea}
              value={reason}
              onChangeText={setReason}
              placeholder="Customer return, damaged goods..."
              placeholderTextColor="#9ca3af"
              multiline
              numberOfLines={3}
              maxLength={500}
            />
          </View>

          <TouchableOpacity
            style={[styles.refundBtn, refundMutation.isPending && styles.btnDisabled]}
            onPress={handleRefund}
            disabled={refundMutation.isPending}
          >
            {refundMutation.isPending ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.refundBtnText}>
                Refund ${selectedOrder.grandTotal.toFixed(2)}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity style={styles.cancelBtn} onPress={() => setSelectedOrder(null)}>
            <Text style={styles.cancelBtnText}>Cancel</Text>
          </TouchableOpacity>
        </ScrollView>
      ) : (
        <FlatList
          data={paidOrders}
          keyExtractor={o => o.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyText}>No paid orders available for refund</Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.orderRow}
              onPress={() => setSelectedOrder(item)}
            >
              <View style={styles.orderInfo}>
                <Text style={styles.orderId}>#{item.id.slice(-6)}</Text>
                <Text style={styles.orderDate}>
                  {format(new Date(item.paidAt), 'MMM d, HH:mm')}
                </Text>
              </View>
              <View style={styles.orderRight}>
                <Text style={styles.orderTotal}>${item.grandTotal.toFixed(2)}</Text>
                <Text style={styles.orderItems}>{item.items.length} items</Text>
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  header: { padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  title: { fontSize: 20, fontWeight: '700', color: '#111827' },
  list: { padding: 12, gap: 8 },
  orderRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: '#fff', borderRadius: 12, padding: 16,
    borderWidth: 1, borderColor: '#e5e7eb',
  },
  orderInfo: { gap: 2 },
  orderId: { fontSize: 16, fontWeight: '700', color: '#111827' },
  orderDate: { fontSize: 12, color: '#6b7280' },
  orderRight: { alignItems: 'flex-end', gap: 2 },
  orderTotal: { fontSize: 16, fontWeight: '700', color: '#1a56db' },
  orderItems: { fontSize: 12, color: '#6b7280' },
  empty: { padding: 40, alignItems: 'center' },
  emptyText: { color: '#6b7280', fontSize: 14 },
  refundForm: { padding: 20, gap: 16 },
  orderCard: {
    backgroundColor: '#fff', borderRadius: 14, padding: 20,
    gap: 4, borderWidth: 1, borderColor: '#e5e7eb',
  },
  orderCardTitle: { fontSize: 18, fontWeight: '700', color: '#111827' },
  orderCardSub: { fontSize: 13, color: '#6b7280' },
  orderCardTotal: { fontSize: 24, fontWeight: '800', color: '#1a56db', marginTop: 8 },
  field: { gap: 8 },
  label: { fontSize: 14, fontWeight: '600', color: '#374151' },
  textarea: {
    backgroundColor: '#fff', borderWidth: 1, borderColor: '#d1d5db',
    borderRadius: 10, padding: 12, fontSize: 14, color: '#111827',
    minHeight: 80, textAlignVertical: 'top',
  },
  refundBtn: {
    height: 54, backgroundColor: '#dc2626', borderRadius: 14,
    justifyContent: 'center', alignItems: 'center',
  },
  btnDisabled: { opacity: 0.6 },
  refundBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  cancelBtn: {
    height: 48, backgroundColor: '#f3f4f6', borderRadius: 12,
    justifyContent: 'center', alignItems: 'center',
  },
  cancelBtnText: { color: '#374151', fontSize: 15, fontWeight: '600' },
});
