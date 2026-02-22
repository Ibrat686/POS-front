import type { CartItem, PaymentSplit } from '@/types/domain';

export interface OrderTotals {
  subtotal: number;      // sum of (qty * unitPrice) before discounts
  discountTotal: number; // sum of all item discounts
  taxableAmount: number; // subtotal - discountTotal
  taxTotal: number;      // sum of tax per item
  grandTotal: number;    // taxableAmount + taxTotal
}

/**
 * Computes full order totals from cart items.
 * All amounts are in the smallest monetary unit (e.g., cents or tiyin).
 */
export function computeOrderTotals(items: CartItem[]): OrderTotals {
  let subtotal = 0;
  let discountTotal = 0;
  let taxTotal = 0;

  for (const item of items) {
    const lineSubtotal = round2(item.qty * item.unitPrice);
    const lineDiscount = round2(item.discount * item.qty);
    const lineAfterDiscount = round2(lineSubtotal - lineDiscount);
    const lineTax = round2(lineAfterDiscount * item.taxRate);

    subtotal += lineSubtotal;
    discountTotal += lineDiscount;
    taxTotal += lineTax;
  }

  subtotal = round2(subtotal);
  discountTotal = round2(discountTotal);
  taxTotal = round2(taxTotal);

  const taxableAmount = round2(subtotal - discountTotal);
  const grandTotal = round2(taxableAmount + taxTotal);

  return { subtotal, discountTotal, taxableAmount, taxTotal, grandTotal };
}

/**
 * Computes per-item line total after discount and tax.
 */
export function computeLineTotal(item: CartItem): number {
  const lineSubtotal = round2(item.qty * item.unitPrice);
  const lineDiscount = round2(item.discount * item.qty);
  const lineAfterDiscount = round2(lineSubtotal - lineDiscount);
  const lineTax = round2(lineAfterDiscount * item.taxRate);
  return round2(lineAfterDiscount + lineTax);
}

/**
 * Validates payment splits sum matches the grand total.
 */
export function validatePaymentSplits(
  splits: PaymentSplit[],
  grandTotal: number,
): boolean {
  const totalPaid = round2(splits.reduce((sum, s) => sum + s.amount, 0));
  return Math.abs(totalPaid - grandTotal) < 0.01;
}

/**
 * Computes cash change for simple cash payment.
 */
export function computeCashChange(cashTendered: number, grandTotal: number): number {
  return Math.max(0, round2(cashTendered - grandTotal));
}

/**
 * Rounds to 2 decimal places using symmetric rounding.
 */
export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Validates a refund does not exceed original order total.
 */
export function validateRefundAmount(refundAmount: number, originalTotal: number): boolean {
  return refundAmount > 0 && refundAmount <= originalTotal;
}

/**
 * Validates stock availability for a cart item.
 */
export function validateStock(
  available: number,
  reserved: number,
  requestedQty: number,
  allowNegative: boolean,
): { ok: boolean; message?: string } {
  const effective = available - reserved;
  if (!allowNegative && requestedQty > effective) {
    return {
      ok: false,
      message: `Insufficient stock. Available: ${effective}, Requested: ${requestedQty}`,
    };
  }
  return { ok: true };
}

// ─── Reorder Formula ──────────────────────────────────────────────────────────

/**
 * Computes the recommended reorder quantity.
 *
 * Formula (inventory management standard):
 *   reorderQty = avgDailySales × leadTime + safetyStock − currentStock
 *
 * @param avgDailySales - Average units sold per day over the analysis window
 * @param leadTime      - Supplier lead time in days
 * @param safetyStock   - Buffer stock to prevent stockout during lead time variance
 * @param currentStock  - Current on-hand stock (qty − reservedQty)
 * @returns             - Units to order; 0 if current stock is sufficient
 */
export function computeReorderQty(
  avgDailySales: number,
  leadTime: number,
  safetyStock: number,
  currentStock: number,
): number {
  if (avgDailySales < 0 || leadTime < 0 || safetyStock < 0) {
    throw new Error('Reorder params must be non-negative');
  }
  const demand = avgDailySales * leadTime;
  const raw = demand + safetyStock - currentStock;
  return Math.max(0, Math.ceil(raw));
}

/**
 * Validates a reorder suggestion from the AI against the formula.
 * Returns validity, the formula-computed value, and the variance percentage.
 */
export function validateReorderSuggestion(
  suggestedQty: number,
  avgDailySales: number,
  leadTime: number,
  safetyStock: number,
  currentStock: number,
): { valid: boolean; computed: number; variancePct: number } {
  const computed = computeReorderQty(avgDailySales, leadTime, safetyStock, currentStock);
  const variancePct =
    computed > 0 ? Math.round((Math.abs(suggestedQty - computed) / computed) * 100) : 0;
  return {
    valid: variancePct <= 10, // accept within 10% of formula
    computed,
    variancePct,
  };
}
