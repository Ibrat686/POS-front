import React, { memo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import type { CartItem as CartItemType } from '@/types/domain';
import { computeLineTotal } from '@/utils/orderMath';

interface CartItemProps {
  item: CartItemType;
  onIncrement: () => void;
  onDecrement: () => void;
  onRemove: () => void;
  canDiscount?: boolean;
  onEditDiscount?: () => void;
}

export const CartItemRow = memo(
  ({ item, onIncrement, onDecrement, onRemove, canDiscount, onEditDiscount }: CartItemProps) => {
    const lineTotal = computeLineTotal(item);

    return (
      <View style={styles.row}>
        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
          <Text style={styles.sku}>{item.sku}</Text>
          {item.discount > 0 && (
            <Text style={styles.discount}>
              Discount: -{item.discount.toFixed(2)} × {item.qty}
            </Text>
          )}
        </View>

        <View style={styles.controls}>
          <View style={styles.qtyRow}>
            <TouchableOpacity style={styles.qtyBtn} onPress={onDecrement}>
              <Text style={styles.qtyBtnText}>−</Text>
            </TouchableOpacity>
            <Text style={styles.qty}>{item.qty}</Text>
            <TouchableOpacity style={styles.qtyBtn} onPress={onIncrement}>
              <Text style={styles.qtyBtnText}>+</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.lineTotal}>
            ${lineTotal.toFixed(2)}
          </Text>
          <View style={styles.actions}>
            {canDiscount && (
              <TouchableOpacity onPress={onEditDiscount} style={styles.actionBtn}>
                <Text style={styles.discountBtnText}>%</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={onRemove} style={styles.actionBtn}>
              <Text style={styles.removeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  },
);

CartItemRow.displayName = 'CartItemRow';

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
    backgroundColor: '#fff',
  },
  info: { flex: 1, marginRight: 8 },
  name: { fontSize: 14, fontWeight: '600', color: '#111827' },
  sku: { fontSize: 11, color: '#9ca3af', marginTop: 1 },
  discount: { fontSize: 11, color: '#f59e0b', marginTop: 2 },
  controls: { alignItems: 'flex-end', gap: 4 },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  qtyBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  qtyBtnText: { fontSize: 18, color: '#374151', fontWeight: '600', lineHeight: 22 },
  qty: { fontSize: 15, fontWeight: '700', color: '#111827', minWidth: 24, textAlign: 'center' },
  lineTotal: { fontSize: 14, fontWeight: '700', color: '#1a56db' },
  actions: { flexDirection: 'row', gap: 4 },
  actionBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#f9fafb',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  discountBtnText: { fontSize: 13, fontWeight: '700', color: '#f59e0b' },
  removeBtnText: { fontSize: 12, color: '#ef4444' },
});
