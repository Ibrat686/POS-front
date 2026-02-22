/**
 * Contract validation tests.
 *
 * These tests verify that Zod schemas correctly accept valid backend
 * responses and reject malformed/missing-field responses.
 *
 * If any of these fail, it means the backend changed its contract and
 * the Zod schemas (and/or domain types) must be updated before deploying.
 */

import {
  LoginResponseSchema,
  SubscriptionSchema,
  AIUsageSchema,
  AIChatResponseSchema,
  DashboardOverviewSchema,
  SalesByBranchSchema,
  ProductSchema,
  StockBalanceSchema,
  InvoiceParseResponseSchema,
  SyncPushResponseSchema,
  SyncBootstrapSchema,
  ReorderJobResultSchema,
  validateResponse,
} from '../../src/components/schemas/apiSchemas';

// ─── Auth ─────────────────────────────────────────────────────────────────────

describe('LoginResponseSchema', () => {
  const valid = {
    accessToken: 'eyJ...',
    refreshToken: 'eyJ...',
    expiresIn: 3600,
    user: {
      id: '64abc123',
      email: 'alice@example.com',
      name: 'Alice',
      role: 'manager',
      tenantId: '64tenant1',
    },
  };

  it('accepts valid login response', () => {
    expect(LoginResponseSchema.safeParse(valid).success).toBe(true);
  });

  it('rejects response with invalid role', () => {
    const invalid = { ...valid, user: { ...valid.user, role: 'wizard' } };
    expect(LoginResponseSchema.safeParse(invalid).success).toBe(false);
  });

  it('rejects response missing refreshToken', () => {
    const { refreshToken: _, ...rest } = valid;
    expect(LoginResponseSchema.safeParse(rest).success).toBe(false);
  });

  it('rejects negative expiresIn', () => {
    expect(
      LoginResponseSchema.safeParse({ ...valid, expiresIn: -1 }).success,
    ).toBe(false);
  });
});

// ─── Billing ──────────────────────────────────────────────────────────────────

describe('SubscriptionSchema', () => {
  const valid = {
    tenantId: 't1',
    plan: 'pro',
    status: 'active',
  };

  it('accepts valid active subscription', () => {
    expect(SubscriptionSchema.safeParse(valid).success).toBe(true);
  });

  it('accepts trialing status', () => {
    expect(
      SubscriptionSchema.safeParse({ ...valid, status: 'trialing' }).success,
    ).toBe(true);
  });

  it('rejects unknown plan', () => {
    expect(
      SubscriptionSchema.safeParse({ ...valid, plan: 'enterprise2' }).success,
    ).toBe(false);
  });

  it('rejects unknown status', () => {
    expect(
      SubscriptionSchema.safeParse({ ...valid, status: 'frozen' }).success,
    ).toBe(false);
  });
});

describe('AIUsageSchema', () => {
  const valid = {
    tenantId: 't1',
    monthlyCapUsd: 50.0,
    currentMonthUsd: 12.34,
    month: '2026-02',
  };

  it('accepts valid usage', () => {
    expect(AIUsageSchema.safeParse(valid).success).toBe(true);
  });

  it('rejects negative cap', () => {
    expect(
      AIUsageSchema.safeParse({ ...valid, monthlyCapUsd: -1 }).success,
    ).toBe(false);
  });

  it('rejects missing month', () => {
    const { month: _, ...rest } = valid;
    expect(AIUsageSchema.safeParse(rest).success).toBe(false);
  });
});

// ─── AI Chat ──────────────────────────────────────────────────────────────────

describe('AIChatResponseSchema', () => {
  const valid = {
    sessionId: 'sess-001',
    message: 'Revenue is $12,345 for the period.',
    toolCalls: [],
    dataRange: { from: '2026-01-01', to: '2026-02-01' },
    freshness: 'live',
  };

  it('accepts valid chat response', () => {
    expect(AIChatResponseSchema.safeParse(valid).success).toBe(true);
  });

  it('accepts minimal response (no optional fields)', () => {
    expect(
      AIChatResponseSchema.safeParse({
        sessionId: 'sess-001',
        message: 'OK',
      }).success,
    ).toBe(true);
  });

  it('rejects invalid freshness', () => {
    expect(
      AIChatResponseSchema.safeParse({ ...valid, freshness: 'cold' }).success,
    ).toBe(false);
  });
});

// ─── Dashboard ────────────────────────────────────────────────────────────────

describe('DashboardOverviewSchema', () => {
  const valid = {
    period: { from: '2026-01-01', to: '2026-01-31' },
    totals: {
      orderCount: 120,
      revenue: 5000,
      refundCount: 3,
      refundAmount: 90,
    },
    netRevenue: 4910,
    summariesByDay: [
      {
        date: '2026-01-01',
        orderCount: 10,
        revenue: 400,
        taxTotal: 40,
        discountTotal: 0,
        avgOrderValue: 40,
        refundCount: 0,
        refundAmount: 0,
      },
    ],
  };

  it('accepts valid dashboard overview', () => {
    expect(DashboardOverviewSchema.safeParse(valid).success).toBe(true);
  });

  it('accepts empty summariesByDay', () => {
    expect(
      DashboardOverviewSchema.safeParse({ ...valid, summariesByDay: [] })
        .success,
    ).toBe(true);
  });

  it('rejects missing period', () => {
    const { period: _, ...rest } = valid;
    expect(DashboardOverviewSchema.safeParse(rest).success).toBe(false);
  });

  it('rejects negative revenue', () => {
    expect(
      DashboardOverviewSchema.safeParse({
        ...valid,
        totals: { ...valid.totals, revenue: -1 },
      }).success,
    ).toBe(false);
  });
});

describe('SalesByBranchSchema', () => {
  it('accepts valid branch revenue list', () => {
    expect(
      SalesByBranchSchema.safeParse([
        { _id: 'branch-1', totalRevenue: 1000, totalOrders: 25, totalRefunds: 1 },
      ]).success,
    ).toBe(true);
  });

  it('accepts empty list', () => {
    expect(SalesByBranchSchema.safeParse([]).success).toBe(true);
  });
});

// ─── Inventory ────────────────────────────────────────────────────────────────

describe('ProductSchema', () => {
  const valid = {
    id: 'p1',
    tenantId: 't1',
    sku: 'SKU-001',
    name: 'Coffee',
    price: 5.5,
    costPrice: 3.0,
    taxRate: 0.1,
    unit: 'pcs',
    isActive: true,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-15T10:00:00Z',
  };

  it('accepts valid product', () => {
    expect(ProductSchema.safeParse(valid).success).toBe(true);
  });

  it('accepts product with optional fields', () => {
    expect(
      ProductSchema.safeParse({
        ...valid,
        barcode: '1234567890123',
        reorderPoint: 10,
        imageUrl: 'https://cdn.example.com/coffee.jpg',
      }).success,
    ).toBe(true);
  });

  it('rejects invalid unit', () => {
    expect(
      ProductSchema.safeParse({ ...valid, unit: 'ton' }).success,
    ).toBe(false);
  });

  it('rejects taxRate > 1', () => {
    expect(
      ProductSchema.safeParse({ ...valid, taxRate: 1.5 }).success,
    ).toBe(false);
  });

  it('rejects negative price', () => {
    expect(
      ProductSchema.safeParse({ ...valid, price: -1 }).success,
    ).toBe(false);
  });
});

// ─── AI Invoice ───────────────────────────────────────────────────────────────

describe('InvoiceParseResponseSchema', () => {
  const valid = {
    items: [
      { name: 'Coffee Beans', qty: 10, unitPrice: 15.5 },
      { name: 'Sugar 1kg', sku: 'SUG-001', qty: 5, unitPrice: 2.0 },
    ],
    supplierName: 'SupplyCo',
    invoiceDate: '2026-01-15',
    totalAmount: 165.0,
  };

  it('accepts valid invoice parse response', () => {
    expect(InvoiceParseResponseSchema.safeParse(valid).success).toBe(true);
  });

  it('accepts minimal response without optional fields', () => {
    expect(
      InvoiceParseResponseSchema.safeParse({
        items: [{ name: 'Widget', qty: 1, unitPrice: 9.99 }],
      }).success,
    ).toBe(true);
  });

  it('rejects empty items array (invalid invoice)', () => {
    expect(
      InvoiceParseResponseSchema.safeParse({ ...valid, items: [] }).success,
    ).toBe(false);
  });

  it('rejects item with zero or negative qty', () => {
    const badItem = { name: 'Broken', qty: 0, unitPrice: 5 };
    expect(
      InvoiceParseResponseSchema.safeParse({ items: [badItem] }).success,
    ).toBe(false);
  });

  it('rejects item with negative unitPrice', () => {
    const badItem = { name: 'Broken', qty: 1, unitPrice: -5 };
    expect(
      InvoiceParseResponseSchema.safeParse({ items: [badItem] }).success,
    ).toBe(false);
  });
});

// ─── Sync ─────────────────────────────────────────────────────────────────────

describe('SyncPushResponseSchema', () => {
  it('accepts all accepted results', () => {
    expect(
      SyncPushResponseSchema.safeParse({
        results: [
          { id: 'e1', status: 'accepted' },
          { id: 'e2', status: 'duplicate' },
        ],
      }).success,
    ).toBe(true);
  });

  it('accepts error result with message', () => {
    expect(
      SyncPushResponseSchema.safeParse({
        results: [
          { id: 'e3', status: 'error', error: 'Invalid payload' },
        ],
      }).success,
    ).toBe(true);
  });

  it('rejects invalid status', () => {
    expect(
      SyncPushResponseSchema.safeParse({
        results: [{ id: 'e4', status: 'ignored' }],
      }).success,
    ).toBe(false);
  });
});

// ─── Reorder Job Result ───────────────────────────────────────────────────────

describe('ReorderJobResultSchema', () => {
  const valid = {
    items: [
      {
        productId: 'p1',
        productName: 'Coffee',
        currentStock: 10,
        avgDailySales: 5,
        leadTime: 3,
        safetyStock: 8,
        suggestedQty: 13, // formula: 5*3+8-10=13
      },
    ],
    generatedAt: '2026-02-22T10:00:00Z',
    status: 'draft',
  };

  it('accepts valid reorder result', () => {
    expect(ReorderJobResultSchema.safeParse(valid).success).toBe(true);
  });

  it('rejects empty items', () => {
    expect(
      ReorderJobResultSchema.safeParse({ ...valid, items: [] }).success,
    ).toBe(false);
  });

  it('rejects status other than draft', () => {
    expect(
      ReorderJobResultSchema.safeParse({ ...valid, status: 'approved' }).success,
    ).toBe(false);
  });
});

// ─── validateResponse helper ──────────────────────────────────────────────────

describe('validateResponse helper', () => {
  it('returns parsed data when valid', () => {
    const result = validateResponse(
      AIUsageSchema,
      {
        tenantId: 't1',
        monthlyCapUsd: 50,
        currentMonthUsd: 10,
        month: '2026-02',
      },
      'test',
    );
    expect(result.currentMonthUsd).toBe(10);
  });

  it('returns raw data with warning when invalid (graceful degradation)', () => {
    const raw = { tenantId: 't1', monthlyCapUsd: 'bad' };
    // Should not throw — returns raw data
    const result = validateResponse(AIUsageSchema, raw, 'test-graceful');
    expect(result).toBe(raw);
  });
});
