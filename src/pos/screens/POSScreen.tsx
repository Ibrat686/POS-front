import React, { useState, useCallback, useMemo } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { ProductGrid } from '../components/ProductGrid';
import { PaymentModal } from '../components/PaymentModal';
import { useCart } from '../hooks/useCart';
import { useCreateOrder } from '../hooks/useOrders';
import { useShiftStore } from '@/store/shiftStore';
import { usePermission } from '@/hooks/usePermission';
import { useNetInfo } from '@/hooks/useNetInfo';
import { storageGet, STORAGE_KEYS } from '@/utils/storage';
import { apiGet } from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';
import type { Product, PaymentMethod } from '@/types/domain';

export function POSScreen() {
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState<string | undefined>();
  const [showPayment, setShowPayment] = useState(false);

  const { activeShift, activeBranchId } = useShiftStore();
  const { can } = usePermission();
  const { isConnected } = useNetInfo();
  const cart = useCart();
  const createOrder = useCreateOrder();

  // Load products — prefer server when online, fall back to MMKV offline cache
  const { data: onlineProducts, isLoading } = useQuery({
    queryKey: ['products', search, categoryId],
    queryFn: () => apiGet<{ data: Product[] }>(ENDPOINTS.PRODUCTS.LIST, {
      search: search || undefined,
      categoryId,
      isActive: 'true',
      limit: 100,
    }).then(r => r.data),
    enabled: isConnected,
    staleTime: 60_000,
  });

  const offlineProducts = useMemo(
    () => storageGet<Product[]>(STORAGE_KEYS.OFFLINE_PRODUCTS) ?? [],
    [],
  );

  const products = useMemo(() => {
    const base = isConnected ? (onlineProducts ?? []) : offlineProducts;
    if (!search) return base;
    const q = search.toLowerCase();
    return base.filter(
      p => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q),
    );
  }, [isConnected, onlineProducts, offlineProducts, search]);

  const handleAddProduct = useCallback(
    (product: Product) => {
      if (!can('pos:create_order')) {
        Alert.alert('Permission denied', 'You cannot add items.');
        return;
      }
      const result = cart.addProduct(product);
      if (!result.ok) {
        Alert.alert('Cannot add item', result.message ?? 'Error');
      }
    },
    [cart, can],
  );

  const handleConfirmPayment = useCallback(
    async (method: PaymentMethod) => {
      try {
        const order = await createOrder.mutateAsync();
        setShowPayment(false);
        if (order) {
          Alert.alert('✅ Payment Successful', `Order #${order.receiptNumber ?? order.id.slice(-6)} — $${order.grandTotal.toFixed(2)}`);
        } else {
          Alert.alert('Saved Offline', 'Order queued for sync when connection is restored.');
        }
      } catch (e) {
        Alert.alert('Payment Failed', (e as Error).message);
      }
    },
    [createOrder],
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.title}>POS</Text>
          {!isConnected && (
            <View style={styles.offlineBadge}>
              <Text style={styles.offlineBadgeText}>OFFLINE</Text>
            </View>
          )}
          {!activeShift && (
            <View style={styles.noShiftBadge}>
              <Text style={styles.noShiftText}>No Shift</Text>
            </View>
          )}
        </View>

        {cart.itemCount > 0 && (
          <TouchableOpacity
            style={styles.cartBtn}
            onPress={() => setShowPayment(true)}
            disabled={!can('pos:create_order')}
          >
            <Text style={styles.cartBtnText}>
              🛒 {cart.itemCount} · ${cart.grandTotal.toFixed(2)}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Search */}
      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Search products or scan barcode..."
          placeholderTextColor="#9ca3af"
          returnKeyType="search"
          clearButtonMode="while-editing"
        />
      </View>

      {/* Product grid */}
      {isLoading && isConnected ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color="#1a56db" />
        </View>
      ) : (
        <ProductGrid
          products={products}
          onAddProduct={handleAddProduct}
          branchId={activeBranchId ?? ''}
        />
      )}

      {/* No-shift warning */}
      {!activeShift && (
        <View style={styles.noShiftBanner}>
          <Text style={styles.noShiftBannerText}>
            ⚠️ Open a shift from the Shift tab to start selling
          </Text>
        </View>
      )}

      {/* Payment modal */}
      <PaymentModal
        visible={showPayment}
        grandTotal={cart.grandTotal}
        onClose={() => setShowPayment(false)}
        onConfirm={handleConfirmPayment}
        isLoading={createOrder.isPending}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#fff',
    borderBottomWidth: 1, borderBottomColor: '#e5e7eb',
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 22, fontWeight: '800', color: '#111827' },
  offlineBadge: {
    backgroundColor: '#fef3c7', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2,
  },
  offlineBadgeText: { fontSize: 10, fontWeight: '700', color: '#d97706' },
  noShiftBadge: {
    backgroundColor: '#fee2e2', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2,
  },
  noShiftText: { fontSize: 10, fontWeight: '700', color: '#dc2626' },
  cartBtn: {
    backgroundColor: '#1a56db', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8,
  },
  cartBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  searchRow: { paddingHorizontal: 12, paddingVertical: 8, backgroundColor: '#fff' },
  searchInput: {
    height: 42, backgroundColor: '#f3f4f6', borderRadius: 10,
    paddingHorizontal: 14, fontSize: 14, color: '#111827',
  },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  noShiftBanner: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: '#fef3c7', padding: 12, alignItems: 'center',
  },
  noShiftBannerText: { fontSize: 13, color: '#92400e', fontWeight: '600' },
});
