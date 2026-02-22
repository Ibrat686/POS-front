import React, { memo, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import type { Product } from '@/types/domain';
import { storageGet, STORAGE_KEYS } from '@/utils/storage';
import type { StockBalance } from '@/types/domain';

const { width } = Dimensions.get('window');
const COLUMNS = 3;
const ITEM_WIDTH = (width - 48) / COLUMNS;

interface ProductGridProps {
  products: Product[];
  onAddProduct: (product: Product) => void;
  branchId?: string;
}

function getStockQty(productId: string, branchId: string): number {
  const list = storageGet<StockBalance[]>(STORAGE_KEYS.OFFLINE_STOCK) ?? [];
  const s = list.find(b => b.productId === productId && b.branchId === branchId);
  return s ? s.qty - s.reservedQty : 0;
}

const ProductCard = memo(
  ({
    product,
    onPress,
    branchId,
  }: {
    product: Product;
    onPress: () => void;
    branchId: string;
  }) => {
    const stock = getStockQty(product.id, branchId);
    const outOfStock = stock <= 0;

    return (
      <TouchableOpacity
        style={[styles.card, outOfStock && styles.cardDisabled]}
        onPress={onPress}
        disabled={outOfStock}
        activeOpacity={0.75}
      >
        <View style={styles.cardInner}>
          <View style={styles.iconBox}>
            <Text style={styles.icon}>📦</Text>
          </View>
          <Text style={styles.name} numberOfLines={2}>
            {product.name}
          </Text>
          <Text style={styles.price}>
            {product.price.toLocaleString('en-US', {
              style: 'currency',
              currency: 'USD',
              minimumFractionDigits: 2,
            })}
          </Text>
          <View style={[styles.stockBadge, outOfStock && styles.stockBadgeEmpty]}>
            <Text style={[styles.stockText, outOfStock && styles.stockTextEmpty]}>
              {outOfStock ? 'Out' : `${stock} left`}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  },
);

ProductCard.displayName = 'ProductCard';

export const ProductGrid = memo(
  ({ products, onAddProduct, branchId = '' }: ProductGridProps) => {
    const renderItem = useCallback(
      ({ item }: { item: Product }) => (
        <ProductCard
          product={item}
          onPress={() => onAddProduct(item)}
          branchId={branchId}
        />
      ),
      [onAddProduct, branchId],
    );

    const keyExtractor = useCallback((item: Product) => item.id, []);

    return (
      <FlashList
        data={products}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        numColumns={COLUMNS}
        estimatedItemSize={140}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
      />
    );
  },
);

ProductGrid.displayName = 'ProductGrid';

const styles = StyleSheet.create({
  listContent: { padding: 8 },
  card: {
    width: ITEM_WIDTH,
    margin: 4,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    overflow: 'hidden',
  },
  cardDisabled: { opacity: 0.45 },
  cardInner: { padding: 10, alignItems: 'center', gap: 6 },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: '#eff6ff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  icon: { fontSize: 22 },
  name: { fontSize: 12, fontWeight: '600', color: '#1f2937', textAlign: 'center' },
  price: { fontSize: 13, fontWeight: '700', color: '#1a56db' },
  stockBadge: {
    backgroundColor: '#dcfce7',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  stockBadgeEmpty: { backgroundColor: '#fee2e2' },
  stockText: { fontSize: 10, color: '#16a34a', fontWeight: '600' },
  stockTextEmpty: { color: '#dc2626' },
});
