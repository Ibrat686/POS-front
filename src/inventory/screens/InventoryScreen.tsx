import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ActivityIndicator, FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useProducts } from '../hooks/useProducts';
import { useStockBalances } from '../hooks/useStock';
import { useShiftStore } from '@/store/shiftStore';
import type { Product } from '@/types/domain';

interface Props {
  navigation: { navigate: (screen: string, params?: object) => void };
}

export function InventoryScreen({ navigation }: Props) {
  const [search, setSearch] = useState('');
  const { activeBranchId } = useShiftStore();

  const { data, isLoading } = useProducts({
    search: search || undefined,
    isActive: true,
    limit: 50,
  });
  const stock = useStockBalances(activeBranchId ?? undefined);

  const stockMap = new Map(
    (stock.data ?? []).map(s => [s.productId, s]),
  );

  const renderProduct = ({ item }: { item: Product }) => {
    const s = stockMap.get(item.id);
    const qty = s ? s.qty - s.reservedQty : null;
    const low = qty !== null && item.reorderPoint != null && qty <= item.reorderPoint;

    return (
      <TouchableOpacity
        style={styles.row}
        onPress={() => navigation.navigate('StockAdjust', { productId: item.id, product: item })}
      >
        <View style={styles.rowLeft}>
          <Text style={styles.name}>{item.name}</Text>
          <Text style={styles.sku}>{item.sku}</Text>
        </View>
        <View style={styles.rowRight}>
          <View style={[styles.stockBadge, low && styles.lowBadge]}>
            <Text style={[styles.stockQty, low && styles.lowQty]}>
              {qty !== null ? qty : '—'} {item.unit}
            </Text>
          </View>
          <Text style={styles.price}>${item.price.toFixed(2)}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Inventory</Text>
        <TouchableOpacity
          style={styles.scanBtn}
          onPress={() => navigation.navigate('InvoiceScan')}
        >
          <Text style={styles.scanBtnText}>📷 Scan Invoice</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Search products..."
          placeholderTextColor="#9ca3af"
          clearButtonMode="while-editing"
        />
      </View>

      {isLoading ? (
        <ActivityIndicator style={styles.loading} size="large" color="#1a56db" />
      ) : (
        <FlatList
          data={data?.data ?? []}
          keyExtractor={p => p.id}
          renderItem={renderProduct}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyText}>No products found</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e5e7eb',
  },
  title: { fontSize: 20, fontWeight: '700', color: '#111827' },
  scanBtn: {
    backgroundColor: '#eff6ff', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6,
  },
  scanBtnText: { fontSize: 13, fontWeight: '600', color: '#1a56db' },
  searchRow: { padding: 12, backgroundColor: '#fff' },
  searchInput: {
    height: 42, backgroundColor: '#f3f4f6', borderRadius: 10,
    paddingHorizontal: 14, fontSize: 14, color: '#111827',
  },
  loading: { marginTop: 60 },
  list: { padding: 12, gap: 8 },
  row: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: '#fff', borderRadius: 12, padding: 14,
    borderWidth: 1, borderColor: '#e5e7eb',
  },
  rowLeft: { flex: 1, gap: 2 },
  name: { fontSize: 14, fontWeight: '600', color: '#111827' },
  sku: { fontSize: 11, color: '#9ca3af' },
  rowRight: { alignItems: 'flex-end', gap: 4 },
  stockBadge: { backgroundColor: '#f0fdf4', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 },
  lowBadge: { backgroundColor: '#fef3c7' },
  stockQty: { fontSize: 13, fontWeight: '700', color: '#16a34a' },
  lowQty: { color: '#d97706' },
  price: { fontSize: 13, color: '#6b7280' },
  empty: { padding: 40, alignItems: 'center' },
  emptyText: { color: '#6b7280' },
});
