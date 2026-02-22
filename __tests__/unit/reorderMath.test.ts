/**
 * Unit tests for reorder formula.
 *
 * Formula: reorderQty = avgDailySales × leadTime + safetyStock − currentStock
 *
 * These tests verify:
 *   1. Correct computation from inputs
 *   2. Edge cases (zero sales, already enough stock)
 *   3. Validation of AI-suggested quantities against formula
 *   4. Invalid input rejection
 */

import {
  computeReorderQty,
  validateReorderSuggestion,
} from '../../src/utils/orderMath';

describe('computeReorderQty', () => {
  it('computes basic reorder quantity correctly', () => {
    // avgDailySales=10, leadTime=5, safetyStock=20, currentStock=30
    // demand = 10 * 5 = 50
    // raw = 50 + 20 - 30 = 40
    expect(computeReorderQty(10, 5, 20, 30)).toBe(40);
  });

  it('returns 0 when current stock is sufficient', () => {
    // avgDailySales=5, leadTime=3, safetyStock=10, currentStock=100
    // demand = 15, raw = 15 + 10 - 100 = -75 → max(0, -75) = 0
    expect(computeReorderQty(5, 3, 10, 100)).toBe(0);
  });

  it('returns 0 when stock exactly meets demand + safety', () => {
    // demand = 5 * 3 = 15, raw = 15 + 10 - 25 = 0
    expect(computeReorderQty(5, 3, 10, 25)).toBe(0);
  });

  it('uses ceil rounding (always orders whole units)', () => {
    // avgDailySales=1.5, leadTime=2, safetyStock=3, currentStock=4
    // demand = 3, raw = 3 + 3 - 4 = 2.0 → ceil(2.0) = 2
    expect(computeReorderQty(1.5, 2, 3, 4)).toBe(2);
  });

  it('uses ceil rounding for fractional results', () => {
    // avgDailySales=3.3, leadTime=2, safetyStock=5, currentStock=10
    // demand = 6.6, raw = 6.6 + 5 - 10 = 1.6 → ceil(1.6) = 2
    expect(computeReorderQty(3.3, 2, 5, 10)).toBe(2);
  });

  it('handles zero daily sales (only safety stock shortfall)', () => {
    // demand = 0, raw = 0 + 10 - 3 = 7
    expect(computeReorderQty(0, 7, 10, 3)).toBe(7);
  });

  it('handles zero safety stock', () => {
    // demand = 10, raw = 10 + 0 - 4 = 6
    expect(computeReorderQty(2, 5, 0, 4)).toBe(6);
  });

  it('handles zero current stock (critical stockout scenario)', () => {
    // demand = 20, raw = 20 + 10 - 0 = 30
    expect(computeReorderQty(4, 5, 10, 0)).toBe(30);
  });

  it('rejects negative avgDailySales', () => {
    expect(() => computeReorderQty(-1, 5, 10, 20)).toThrow(
      'Reorder params must be non-negative',
    );
  });

  it('rejects negative leadTime', () => {
    expect(() => computeReorderQty(5, -1, 10, 20)).toThrow(
      'Reorder params must be non-negative',
    );
  });

  it('rejects negative safetyStock', () => {
    expect(() => computeReorderQty(5, 3, -5, 20)).toThrow(
      'Reorder params must be non-negative',
    );
  });
});

describe('validateReorderSuggestion', () => {
  it('validates when AI suggestion matches formula exactly', () => {
    // computed = computeReorderQty(10, 5, 20, 30) = 40
    const { valid, computed, variancePct } = validateReorderSuggestion(
      40, 10, 5, 20, 30,
    );
    expect(valid).toBe(true);
    expect(computed).toBe(40);
    expect(variancePct).toBe(0);
  });

  it('validates when AI suggestion is within 10% of formula', () => {
    // computed = 40, 10% = 4 → accept 36..44
    const result36 = validateReorderSuggestion(36, 10, 5, 20, 30);
    const result44 = validateReorderSuggestion(44, 10, 5, 20, 30);
    expect(result36.valid).toBe(true);
    expect(result44.valid).toBe(true);
  });

  it('rejects when AI suggestion deviates >10% from formula', () => {
    // computed = 40, >10% off = < 36 or > 44
    const result = validateReorderSuggestion(60, 10, 5, 20, 30);
    expect(result.valid).toBe(false);
    expect(result.variancePct).toBe(50); // (60-40)/40 = 50%
  });

  it('returns the formula-computed value for transparency', () => {
    const { computed } = validateReorderSuggestion(99, 10, 5, 20, 30);
    expect(computed).toBe(40); // formula says 40
  });

  it('handles zero computed quantity (no reorder needed)', () => {
    // stock=100 > demand+safety → computed=0, variancePct=0
    const { valid, computed, variancePct } = validateReorderSuggestion(
      0, 5, 3, 10, 100,
    );
    expect(computed).toBe(0);
    expect(variancePct).toBe(0);
    expect(valid).toBe(true);
  });
});

describe('Reorder formula — SaaS business rules', () => {
  it('manager can only approve after formula validation', () => {
    const items = [
      {
        productId: 'p1',
        avgDailySales: 10,
        leadTime: 5,
        safetyStock: 20,
        currentStock: 30,
        suggestedQty: 40, // exactly formula
      },
      {
        productId: 'p2',
        avgDailySales: 3,
        leadTime: 7,
        safetyStock: 5,
        currentStock: 10,
        suggestedQty: 50, // far from formula: computed = 3*7+5-10 = 16
      },
    ];

    const validated = items.map(item =>
      validateReorderSuggestion(
        item.suggestedQty,
        item.avgDailySales,
        item.leadTime,
        item.safetyStock,
        item.currentStock,
      ),
    );

    expect(validated[0]!.valid).toBe(true);
    expect(validated[1]!.valid).toBe(false);
    expect(validated[1]!.computed).toBe(16); // 3*7 + 5 - 10 = 16

    const allValid = validated.every(v => v.valid);
    expect(allValid).toBe(false); // should block silent auto-approve
  });
});
