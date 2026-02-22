import React, { useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { storageGet, STORAGE_KEYS } from '@/utils/storage';
import { apiGet } from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';
import { useNetInfo } from '@/hooks/useNetInfo';
import type { Product, StockBalance } from '@/types/domain';

export function AnalystDashboardScreen() {
  const { isConnected } = useNetInfo();

  const { data: onlineProducts, isLoading, refetch } = useQuery({
    queryKey: ['analyst', 'products'],
    queryFn: () =>
      apiGet<{ data: Product[] }>(ENDPOINTS.PRODUCTS.LIST, {
        isActive: 'true',
        limit: 100,
      }).then(r => r.data),
    enabled: isConnected,
    staleTime: 5 * 60_000,
  });

  const products = useMemo(() => {
    if (isConnected && onlineProducts) return onlineProducts;
    return storageGet<Product[]>(STORAGE_KEYS.OFFLINE_PRODUCTS) ?? [];
  }, [isConnected, onlineProducts]);

  const stockList = useMemo(
    () => storageGet<StockBalance[]>(STORAGE_KEYS.OFFLINE_STOCK) ?? [],
    [],
  );

  const { lowStock, outOfStock } = useMemo(() => {
    const low: Array<{ product: Product; qty: number }> = [];
    const out: Product[] = [];

    for (const p of products) {
      if (!p.id) continue;
      const balances = stockList.filter(b => b.productId === p.id);
      const totalQty = balances.reduce(
        (sum, b) => sum + (b.qty - b.reservedQty),
        0,
      );

      if (totalQty <= 0) {
        out.push(p);
      } else if (p.reorderPoint != null && totalQty <= p.reorderPoint) {
        low.push({ product: p, qty: totalQty });
      }
    }

    return { lowStock: low, outOfStock: out };
  }, [products, stockList]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Inventory Dashboard</Text>
          {!isConnected && (
            <Text style={styles.offlineNote}>Offline — showing cached data</Text>
          )}
        </View>
        <TouchableOpacity
          style={styles.refreshBtn}
          onPress={() => refetch()}
          disabled={!isConnected || isLoading}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color="#1a56db" />
          ) : (
            <Text style={styles.refreshText}>↻ Refresh</Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* KPI summary */}
        <View style={styles.kpiRow}>
          <KPICard
            label="Products"
            value={String(products.filter(p => p.id).length)}
            icon="📦"
            color="#1a56db"
          />
          <KPICard
            label="Low Stock"
            value={String(lowStock.length)}
            icon="⚠️"
            color="#d97706"
          />
          <KPICard
            label="Out of Stock"
            value={String(outOfStock.length)}
            icon="🚨"
            color="#dc2626"
          />
        </View>

        {/* Low stock alerts */}
        {lowStock.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Low Stock Alerts</Text>
              <View style={styles.warningBadge}>
                <Text style={styles.warningBadgeText}>{lowStock.length}</Text>
              </View>
            </View>
            {lowStock.map(({ product, qty }) => (
              <View key={product.id} style={styles.alertRow}>
                <View style={styles.alertLeft}>
                  <Text style={styles.alertName}>{product.name}</Text>
                  <Text style={styles.alertSku}>SKU: {product.sku}</Text>
                </View>
                <View style={styles.alertRight}>
                  <Text style={styles.alertQtyWarn}>
                    {qty} {product.unit}
                  </Text>
                  <Text style={styles.alertReorder}>
                    Reorder at {product.reorderPoint}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Out of stock */}
        {outOfStock.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Out of Stock</Text>
              <View style={styles.dangerBadge}>
                <Text style={styles.dangerBadgeText}>{outOfStock.length}</Text>
              </View>
            </View>
            {outOfStock.map(p => (
              <View key={p.id} style={[styles.alertRow, styles.alertRowRed]}>
                <View style={styles.alertLeft}>
                  <Text style={styles.alertName}>{p.name}</Text>
                  <Text style={styles.alertSku}>SKU: {p.sku}</Text>
                </View>
                <Text style={styles.outText}>0 {p.unit}</Text>
              </View>
            ))}
          </View>
        )}

        {/* All good state */}
        {lowStock.length === 0 && outOfStock.length === 0 && products.length > 0 && (
          <View style={styles.allGoodCard}>
            <Text style={styles.allGoodIcon}>✅</Text>
            <Text style={styles.allGoodTitle}>Stock Levels Look Good</Text>
            <Text style={styles.allGoodSub}>
              All {products.filter(p => p.id).length} products are sufficiently stocked.
            </Text>
          </View>
        )}

        {/* Empty state */}
        {products.length === 0 && !isLoading && (
          <View style={styles.allGoodCard}>
            <Text style={styles.allGoodIcon}>📭</Text>
            <Text style={styles.allGoodTitle}>No Products Found</Text>
            <Text style={styles.allGoodSub}>
              {isConnected
                ? 'No active products found in inventory.'
                : 'No offline data. Connect to the network to load inventory.'}
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function KPICard({
  label, value, icon, color,
}: {
  label: string;
  value: string;
  icon: string;
  color: string;
}) {
  return (
    <View style={[styles.kpiCard, { borderTopColor: color }]}>
      <Text style={styles.kpiIcon}>{icon}</Text>
      <Text style={[styles.kpiValue, { color }]}>{value}</Text>
      <Text style={styles.kpiLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 16, backgroundColor: '#fff',
    borderBottomWidth: 1, borderBottomColor: '#e5e7eb',
  },
  title: { fontSize: 22, fontWeight: '800', color: '#111827' },
  offlineNote: { fontSize: 11, color: '#d97706', marginTop: 2, fontWeight: '600' },
  refreshBtn: {
    backgroundColor: '#eff6ff', borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 6,
  },
  refreshText: { fontSize: 13, color: '#1a56db', fontWeight: '600' },

  scroll: { padding: 16, gap: 14 },

  kpiRow: { flexDirection: 'row', gap: 10 },
  kpiCard: {
    flex: 1, backgroundColor: '#fff', borderRadius: 14, padding: 14,
    alignItems: 'center', gap: 4, borderTopWidth: 3,
    borderWidth: 1, borderColor: '#e5e7eb',
  },
  kpiIcon: { fontSize: 22 },
  kpiValue: { fontSize: 20, fontWeight: '800' },
  kpiLabel: { fontSize: 10, color: '#6b7280', textAlign: 'center' },

  section: {
    backgroundColor: '#fff', borderRadius: 14, padding: 14,
    borderWidth: 1, borderColor: '#e5e7eb', gap: 0,
  },
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 10,
  },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: '#111827' },
  warningBadge: {
    backgroundColor: '#fef3c7', borderRadius: 10,
    paddingHorizontal: 8, paddingVertical: 2,
  },
  warningBadgeText: { fontSize: 11, fontWeight: '700', color: '#d97706' },
  dangerBadge: {
    backgroundColor: '#fee2e2', borderRadius: 10,
    paddingHorizontal: 8, paddingVertical: 2,
  },
  dangerBadgeText: { fontSize: 11, fontWeight: '700', color: '#dc2626' },

  alertRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f3f4f6',
  },
  alertRowRed: { backgroundColor: '#fff5f5', borderRadius: 8, paddingHorizontal: 8 },
  alertLeft: { gap: 2, flex: 1 },
  alertName: { fontSize: 13, fontWeight: '600', color: '#111827' },
  alertSku: { fontSize: 11, color: '#9ca3af' },
  alertRight: { alignItems: 'flex-end', gap: 2 },
  alertQtyWarn: { fontSize: 13, fontWeight: '700', color: '#d97706' },
  alertReorder: { fontSize: 10, color: '#9ca3af' },
  outText: { fontSize: 13, fontWeight: '700', color: '#dc2626' },

  allGoodCard: {
    backgroundColor: '#fff', borderRadius: 16, padding: 32,
    alignItems: 'center', gap: 10,
    borderWidth: 1, borderColor: '#e5e7eb',
  },
  allGoodIcon: { fontSize: 40 },
  allGoodTitle: { fontSize: 16, fontWeight: '700', color: '#374151' },
  allGoodSub: { fontSize: 13, color: '#6b7280', textAlign: 'center' },
});
