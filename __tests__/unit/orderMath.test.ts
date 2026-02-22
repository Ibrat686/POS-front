import {
  computeOrderTotals,
  computeLineTotal,
  computeCashChange,
  validatePaymentSplits,
  validateRefundAmount,
  validateStock,
  round2,
} from '../../src/utils/orderMath';
import type { CartItem } from '../../src/types/domain';

describe('orderMath', () => {
  const item1: CartItem = {
    productId: 'p1', sku: 'SKU-001', name: 'Coffee',
    qty: 2, unitPrice: 5.00, discount: 0, taxRate: 0.1,
  };
  const item2: CartItem = {
    productId: 'p2', sku: 'SKU-002', name: 'Cake',
    qty: 1, unitPrice: 3.50, discount: 0.5, taxRate: 0.05,
  };

  describe('computeOrderTotals', () => {
    it('computes totals for single item with no discount', () => {
      const totals = computeOrderTotals([item1]);
      expect(totals.subtotal).toBe(10.00);       // 2 * 5
      expect(totals.discountTotal).toBe(0);
      expect(totals.taxTotal).toBe(1.00);         // 10 * 0.10
      expect(totals.grandTotal).toBe(11.00);
    });

    it('applies per-unit discount correctly', () => {
      const totals = computeOrderTotals([item2]);
      expect(totals.subtotal).toBe(3.50);
      expect(totals.discountTotal).toBe(0.50);    // 0.5 * 1
      expect(totals.taxableAmount).toBe(3.00);    // 3.50 - 0.50
      expect(totals.taxTotal).toBe(0.15);         // 3.00 * 0.05
      expect(totals.grandTotal).toBe(3.15);
    });

    it('computes totals for multiple items', () => {
      const totals = computeOrderTotals([item1, item2]);
      expect(totals.subtotal).toBe(13.50);        // 10 + 3.50
      expect(totals.discountTotal).toBe(0.50);
      expect(totals.grandTotal).toBe(round2(11.00 + 3.15));
    });

    it('returns zeros for empty cart', () => {
      const totals = computeOrderTotals([]);
      expect(totals.grandTotal).toBe(0);
      expect(totals.subtotal).toBe(0);
    });

    it('handles fractional quantities', () => {
      const item: CartItem = {
        productId: 'p3', sku: 'SKU-003', name: 'Sugar',
        qty: 1.5, unitPrice: 2.00, discount: 0, taxRate: 0,
      };
      const totals = computeOrderTotals([item]);
      expect(totals.subtotal).toBe(3.00);
      expect(totals.grandTotal).toBe(3.00);
    });
  });

  describe('computeLineTotal', () => {
    it('computes correct line total', () => {
      expect(computeLineTotal(item1)).toBe(11.00);
      expect(computeLineTotal(item2)).toBe(3.15);
    });
  });

  describe('computeCashChange', () => {
    it('returns correct change', () => {
      expect(computeCashChange(20, 11.00)).toBe(9.00);
      expect(computeCashChange(11.00, 11.00)).toBe(0);
    });

    it('returns 0 when underpaid', () => {
      expect(computeCashChange(5, 11.00)).toBe(0);
    });
  });

  describe('validatePaymentSplits', () => {
    it('validates correct splits', () => {
      const splits = [
        { method: 'cash' as const, amount: 10 },
        { method: 'card' as const, amount: 1 },
      ];
      expect(validatePaymentSplits(splits, 11.00)).toBe(true);
    });

    it('rejects incorrect splits', () => {
      const splits = [{ method: 'cash' as const, amount: 5 }];
      expect(validatePaymentSplits(splits, 11.00)).toBe(false);
    });

    it('allows tiny floating point tolerance', () => {
      // 0.1 + 0.2 = 0.30000000000000004
      const splits = [{ method: 'cash' as const, amount: 0.1 + 0.2 }];
      expect(validatePaymentSplits(splits, 0.30)).toBe(true);
    });
  });

  describe('validateRefundAmount', () => {
    it('allows valid refund', () => {
      expect(validateRefundAmount(11.00, 11.00)).toBe(true);
      expect(validateRefundAmount(5.00, 11.00)).toBe(true);
    });

    it('rejects refund exceeding original', () => {
      expect(validateRefundAmount(11.01, 11.00)).toBe(false);
    });

    it('rejects zero or negative refund', () => {
      expect(validateRefundAmount(0, 11.00)).toBe(false);
      expect(validateRefundAmount(-1, 11.00)).toBe(false);
    });
  });

  describe('validateStock', () => {
    it('allows order when stock is sufficient', () => {
      expect(validateStock(10, 2, 5, false)).toEqual({ ok: true });
    });

    it('blocks order when stock is insufficient', () => {
      const result = validateStock(5, 2, 5, false);
      expect(result.ok).toBe(false);
      expect(result.message).toMatch(/Insufficient stock/);
    });

    it('allows negative stock when configured', () => {
      expect(validateStock(2, 0, 5, true)).toEqual({ ok: true });
    });
  });

  describe('round2', () => {
    it('rounds to 2 decimal places', () => {
      expect(round2(1.005)).toBe(1.01);
      expect(round2(1.555)).toBe(1.56);
      expect(round2(10)).toBe(10);
    });
  });
});
