import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ActivityIndicator, Alert, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAdjustStock } from '../hooks/useStock';
import { useShiftStore } from '@/store/shiftStore';
import type { Product } from '@/types/domain';

type AdjustType = 'adjustment' | 'purchase' | 'write_off' | 'transfer_in' | 'transfer_out';

const TYPES: { key: AdjustType; label: string; icon: string; color: string }[] = [
  { key: 'purchase', label: 'Receive', icon: '📦', color: '#16a34a' },
  { key: 'adjustment', label: 'Adjust', icon: '✏️', color: '#1a56db' },
  { key: 'write_off', label: 'Write-off', icon: '🗑️', color: '#dc2626' },
  { key: 'transfer_in', label: 'Transfer In', icon: '↓', color: '#7c3aed' },
  { key: 'transfer_out', label: 'Transfer Out', icon: '↑', color: '#ea580c' },
];

interface Props {
  route: { params: { product: Product } };
  navigation: { goBack: () => void };
}

export function StockAdjustScreen({ route, navigation }: Props) {
  const { product } = route.params;
  const { activeBranchId } = useShiftStore();
  const adjust = useAdjustStock();

  const [type, setType] = useState<AdjustType>('adjustment');
  const [qty, setQty] = useState('');
  const [note, setNote] = useState('');

  const isNegative = type === 'write_off' || type === 'transfer_out';

  const handleSubmit = () => {
    if (!activeBranchId) {
      Alert.alert('Error', 'No branch selected.');
      return;
    }
    const qtyNum = parseFloat(qty);
    if (isNaN(qtyNum) || qtyNum <= 0) {
      Alert.alert('Error', 'Enter a valid quantity.');
      return;
    }

    adjust.mutate(
      {
        branchId: activeBranchId,
        productId: product.id,
        qty: isNegative ? -qtyNum : qtyNum,
        type,
        note: note || undefined,
      },
      {
        onSuccess: () => {
          Alert.alert('✅ Done', 'Stock adjusted successfully.');
          navigation.goBack();
        },
        onError: (e) => Alert.alert('Failed', (e as Error).message),
      },
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={navigation.goBack}>
          <Text style={styles.back}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Stock Adjustment</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.productCard}>
          <Text style={styles.productName}>{product.name}</Text>
          <Text style={styles.productSku}>{product.sku}</Text>
        </View>

        <Text style={styles.sectionLabel}>Adjustment Type</Text>
        <View style={styles.typeGrid}>
          {TYPES.map(t => (
            <TouchableOpacity
              key={t.key}
              style={[styles.typeBtn, type === t.key && { borderColor: t.color, backgroundColor: t.color + '15' }]}
              onPress={() => setType(t.key)}
            >
              <Text style={styles.typeIcon}>{t.icon}</Text>
              <Text style={[styles.typeLabel, type === t.key && { color: t.color }]}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Quantity ({isNegative ? 'decrease' : 'increase'})</Text>
          <TextInput
            style={styles.input}
            value={qty}
            onChangeText={setQty}
            keyboardType="decimal-pad"
            placeholder="0"
            placeholderTextColor="#9ca3af"
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Note (optional)</Text>
          <TextInput
            style={styles.textarea}
            value={note}
            onChangeText={setNote}
            placeholder="Reason for adjustment..."
            placeholderTextColor="#9ca3af"
            multiline
            numberOfLines={3}
            maxLength={500}
          />
        </View>

        <TouchableOpacity
          style={[styles.submitBtn, adjust.isPending && styles.btnDisabled]}
          onPress={handleSubmit}
          disabled={adjust.isPending}
        >
          {adjust.isPending ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitBtnText}>Apply Adjustment</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e5e7eb',
  },
  back: { fontSize: 15, color: '#1a56db', fontWeight: '600' },
  title: { fontSize: 18, fontWeight: '700', color: '#111827' },
  scroll: { padding: 20, gap: 16 },
  productCard: {
    backgroundColor: '#fff', borderRadius: 12, padding: 16, gap: 4,
    borderWidth: 1, borderColor: '#e5e7eb',
  },
  productName: { fontSize: 16, fontWeight: '700', color: '#111827' },
  productSku: { fontSize: 12, color: '#9ca3af' },
  sectionLabel: { fontSize: 13, fontWeight: '600', color: '#374151' },
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  typeBtn: {
    flexBasis: '30%', flexGrow: 1, height: 70, borderRadius: 10,
    borderWidth: 2, borderColor: '#e5e7eb', backgroundColor: '#fff',
    justifyContent: 'center', alignItems: 'center', gap: 4,
  },
  typeIcon: { fontSize: 20 },
  typeLabel: { fontSize: 11, fontWeight: '600', color: '#6b7280' },
  field: { gap: 8 },
  label: { fontSize: 14, fontWeight: '600', color: '#374151' },
  input: {
    height: 52, borderWidth: 1.5, borderColor: '#d1d5db', borderRadius: 12,
    paddingHorizontal: 16, fontSize: 20, fontWeight: '700', color: '#111827', backgroundColor: '#fff',
  },
  textarea: {
    backgroundColor: '#fff', borderWidth: 1, borderColor: '#d1d5db',
    borderRadius: 10, padding: 12, fontSize: 14, color: '#111827',
    minHeight: 80, textAlignVertical: 'top',
  },
  submitBtn: {
    height: 54, backgroundColor: '#1a56db', borderRadius: 14,
    justifyContent: 'center', alignItems: 'center',
  },
  btnDisabled: { opacity: 0.6 },
  submitBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
