import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  TextInput,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { PaymentMethod } from '@/types/domain';
import { computeCashChange } from '@/utils/orderMath';

interface PaymentModalProps {
  visible: boolean;
  grandTotal: number;
  onClose: () => void;
  onConfirm: (method: PaymentMethod, cashTendered?: number) => void;
  isLoading?: boolean;
}

const METHODS: { key: PaymentMethod; label: string; icon: string }[] = [
  { key: 'cash', label: 'Cash', icon: '💵' },
  { key: 'card', label: 'Card', icon: '💳' },
  { key: 'transfer', label: 'Transfer', icon: '🏦' },
];

export function PaymentModal({
  visible,
  grandTotal,
  onClose,
  onConfirm,
  isLoading,
}: PaymentModalProps) {
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [cashTendered, setCashTendered] = useState('');

  const change = method === 'cash' && cashTendered
    ? computeCashChange(parseFloat(cashTendered) || 0, grandTotal)
    : 0;

  const canConfirm =
    method !== 'cash' ||
    (parseFloat(cashTendered) || 0) >= grandTotal;

  const handleConfirm = () => {
    onConfirm(method, method === 'cash' ? parseFloat(cashTendered) || grandTotal : undefined);
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <SafeAreaView style={styles.sheet} edges={['bottom']}>
          <View style={styles.handle} />

          <View style={styles.header}>
            <Text style={styles.title}>Payment</Text>
            <TouchableOpacity onPress={onClose}>
              <Text style={styles.closeBtn}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.body}>
            {/* Total */}
            <View style={styles.totalBox}>
              <Text style={styles.totalLabel}>Total Due</Text>
              <Text style={styles.totalAmount}>${grandTotal.toFixed(2)}</Text>
            </View>

            {/* Payment method */}
            <Text style={styles.sectionLabel}>Payment Method</Text>
            <View style={styles.methodRow}>
              {METHODS.map(m => (
                <TouchableOpacity
                  key={m.key}
                  style={[styles.methodBtn, method === m.key && styles.methodBtnActive]}
                  onPress={() => {
                    setMethod(m.key);
                    setCashTendered('');
                  }}
                >
                  <Text style={styles.methodIcon}>{m.icon}</Text>
                  <Text style={[styles.methodLabel, method === m.key && styles.methodLabelActive]}>
                    {m.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Cash tendered */}
            {method === 'cash' && (
              <View style={styles.cashSection}>
                <Text style={styles.sectionLabel}>Cash Tendered</Text>
                <TextInput
                  style={styles.cashInput}
                  value={cashTendered}
                  onChangeText={setCashTendered}
                  keyboardType="decimal-pad"
                  placeholder={`${grandTotal.toFixed(2)}`}
                  placeholderTextColor="#9ca3af"
                />
                {change > 0 && (
                  <View style={styles.changeBox}>
                    <Text style={styles.changeLabel}>Change</Text>
                    <Text style={styles.changeAmount}>${change.toFixed(2)}</Text>
                  </View>
                )}

                {/* Quick amounts */}
                <View style={styles.quickRow}>
                  {[grandTotal, Math.ceil(grandTotal / 10) * 10, Math.ceil(grandTotal / 50) * 50].map(
                    (amt, i) => (
                      <TouchableOpacity
                        key={i}
                        style={styles.quickBtn}
                        onPress={() => setCashTendered(amt.toFixed(2))}
                      >
                        <Text style={styles.quickBtnText}>${amt.toFixed(0)}</Text>
                      </TouchableOpacity>
                    ),
                  )}
                </View>
              </View>
            )}
          </ScrollView>

          {/* Confirm */}
          <View style={styles.footer}>
            <TouchableOpacity
              style={[styles.confirmBtn, (!canConfirm || isLoading) && styles.confirmBtnDisabled]}
              onPress={handleConfirm}
              disabled={!canConfirm || isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.confirmBtnText}>
                  Charge ${grandTotal.toFixed(2)}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  handle: { width: 40, height: 4, backgroundColor: '#d1d5db', borderRadius: 2, alignSelf: 'center', marginTop: 8 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, paddingBottom: 12 },
  title: { fontSize: 20, fontWeight: '700', color: '#111827' },
  closeBtn: { fontSize: 18, color: '#6b7280', padding: 4 },
  body: { padding: 20, paddingTop: 0, gap: 16 },
  totalBox: { backgroundColor: '#f0f9ff', borderRadius: 12, padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { fontSize: 14, color: '#0369a1' },
  totalAmount: { fontSize: 28, fontWeight: '800', color: '#0369a1' },
  sectionLabel: { fontSize: 13, fontWeight: '600', color: '#374151' },
  methodRow: { flexDirection: 'row', gap: 8 },
  methodBtn: { flex: 1, height: 64, borderRadius: 12, backgroundColor: '#f9fafb', borderWidth: 2, borderColor: '#e5e7eb', justifyContent: 'center', alignItems: 'center', gap: 4 },
  methodBtnActive: { borderColor: '#1a56db', backgroundColor: '#eff6ff' },
  methodIcon: { fontSize: 22 },
  methodLabel: { fontSize: 12, fontWeight: '600', color: '#6b7280' },
  methodLabelActive: { color: '#1a56db' },
  cashSection: { gap: 10 },
  cashInput: { height: 52, borderWidth: 1.5, borderColor: '#d1d5db', borderRadius: 10, paddingHorizontal: 14, fontSize: 20, fontWeight: '700', color: '#111827', backgroundColor: '#fff' },
  changeBox: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#f0fdf4', borderRadius: 10, padding: 12 },
  changeLabel: { fontSize: 14, color: '#16a34a' },
  changeAmount: { fontSize: 18, fontWeight: '700', color: '#16a34a' },
  quickRow: { flexDirection: 'row', gap: 8 },
  quickBtn: { flex: 1, height: 40, borderRadius: 8, backgroundColor: '#f3f4f6', justifyContent: 'center', alignItems: 'center' },
  quickBtnText: { fontSize: 13, fontWeight: '600', color: '#374151' },
  footer: { padding: 20, paddingTop: 8 },
  confirmBtn: { height: 56, backgroundColor: '#16a34a', borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  confirmBtnDisabled: { backgroundColor: '#86efac' },
  confirmBtnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
});
