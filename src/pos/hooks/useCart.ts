import { useCallback } from 'react';
import { useCartStore } from '@/store/cartStore';
import { useShiftStore } from '@/store/shiftStore';
import { storageGet } from '@/utils/storage';
import { STORAGE_KEYS } from '@/utils/storage';
import { validateStock } from '@/utils/orderMath';
import type { Product, StockBalance, CartItem } from '@/types/domain';

export function useCart() {
  const cart = useCartStore();
  const { activeShift, activeBranchId } = useShiftStore();

  const addProduct = useCallback(
    (product: Product, qty = 1): { ok: boolean; message?: string } => {
      if (!activeShift) {
        return { ok: false, message: 'Open a shift before adding items' };
      }

      // Check offline stock if available
      const stockList = storageGet<StockBalance[]>(STORAGE_KEYS.OFFLINE_STOCK) ?? [];
      const stock = stockList.find(
        s => s.productId === product.id && s.branchId === (activeBranchId ?? ''),
      );

      if (stock) {
        const result = validateStock(stock.qty, stock.reservedQty, qty, false);
        if (!result.ok) return result;
      }

      const item: CartItem = {
        productId: product.id,
        sku: product.sku,
        name: product.name,
        qty,
        unitPrice: product.price,
        discount: 0,
        taxRate: product.taxRate,
      };

      cart.addItem(item);
      return { ok: true };
    },
    [cart, activeShift, activeBranchId],
  );

  return {
    items: cart.items,
    note: cart.note,
    paymentMethod: cart.paymentMethod,
    paymentSplits: cart.paymentSplits,
    subtotal: cart.subtotal,
    discountTotal: cart.discountTotal,
    taxTotal: cart.taxTotal,
    grandTotal: cart.grandTotal,
    itemCount: cart.items.reduce((sum, i) => sum + i.qty, 0),
    addProduct,
    removeItem: cart.removeItem,
    updateQty: cart.updateQty,
    updateDiscount: cart.updateDiscount,
    setNote: cart.setNote,
    setPaymentMethod: cart.setPaymentMethod,
    setPaymentSplits: cart.setPaymentSplits,
    clearCart: cart.clearCart,
  };
}
