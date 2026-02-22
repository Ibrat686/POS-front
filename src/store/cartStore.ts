import { create } from 'zustand';
import type { CartItem, PaymentMethod, PaymentSplit } from '@/types/domain';
import { computeOrderTotals, round2 } from '@/utils/orderMath';

export interface CartState {
  items: CartItem[];
  note: string;
  paymentMethod: PaymentMethod;
  paymentSplits: PaymentSplit[];

  // Computed totals
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  grandTotal: number;

  // Actions
  addItem: (item: CartItem) => void;
  removeItem: (productId: string) => void;
  updateQty: (productId: string, qty: number) => void;
  updateDiscount: (productId: string, discount: number) => void;
  setNote: (note: string) => void;
  setPaymentMethod: (method: PaymentMethod) => void;
  setPaymentSplits: (splits: PaymentSplit[]) => void;
  clearCart: () => void;
}

const EMPTY_TOTALS = {
  subtotal: 0,
  discountTotal: 0,
  taxTotal: 0,
  grandTotal: 0,
};

function recompute(items: CartItem[]) {
  if (items.length === 0) return EMPTY_TOTALS;
  const t = computeOrderTotals(items);
  return {
    subtotal: t.subtotal,
    discountTotal: t.discountTotal,
    taxTotal: t.taxTotal,
    grandTotal: t.grandTotal,
  };
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  note: '',
  paymentMethod: 'cash',
  paymentSplits: [],
  ...EMPTY_TOTALS,

  addItem: (incoming) => {
    set(state => {
      const existing = state.items.find(i => i.productId === incoming.productId);
      let updated: CartItem[];
      if (existing) {
        updated = state.items.map(i =>
          i.productId === incoming.productId
            ? { ...i, qty: round2(i.qty + incoming.qty) }
            : i,
        );
      } else {
        updated = [...state.items, incoming];
      }
      return { items: updated, ...recompute(updated) };
    });
  },

  removeItem: (productId) => {
    set(state => {
      const updated = state.items.filter(i => i.productId !== productId);
      return { items: updated, ...recompute(updated) };
    });
  },

  updateQty: (productId, qty) => {
    set(state => {
      if (qty <= 0) {
        const updated = state.items.filter(i => i.productId !== productId);
        return { items: updated, ...recompute(updated) };
      }
      const updated = state.items.map(i =>
        i.productId === productId ? { ...i, qty } : i,
      );
      return { items: updated, ...recompute(updated) };
    });
  },

  updateDiscount: (productId, discount) => {
    set(state => {
      const updated = state.items.map(i =>
        i.productId === productId ? { ...i, discount: Math.max(0, discount) } : i,
      );
      return { items: updated, ...recompute(updated) };
    });
  },

  setNote: (note) => set({ note }),

  setPaymentMethod: (method) =>
    set({ paymentMethod: method, paymentSplits: [] }),

  setPaymentSplits: (splits) => set({ paymentSplits: splits }),

  clearCart: () =>
    set({
      items: [],
      note: '',
      paymentMethod: 'cash',
      paymentSplits: [],
      ...EMPTY_TOTALS,
    }),
}));
