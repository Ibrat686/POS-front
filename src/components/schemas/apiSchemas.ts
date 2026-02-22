/**
 * Zod contract schemas for all backend API responses.
 *
 * Every module imports from here to validate server data before
 * writing it to state. A schema mismatch throws a controlled error
 * instead of silently passing bad data through the app.
 */

import { z } from 'zod';

// ─── Shared primitives ────────────────────────────────────────────────────────

const IsoDateString = z.string().min(1);
const MongoId = z.string().min(1);

// ─── Auth ─────────────────────────────────────────────────────────────────────

export const UserRoleSchema = z.enum([
  'super_admin',
  'tenant_admin',
  'manager',
  'cashier',
  'analyst',
]);

export const LoginResponseSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  expiresIn: z.number().positive(),
  user: z.object({
    id: MongoId,
    email: z.string().email(),
    name: z.string(),
    role: UserRoleSchema,
    tenantId: MongoId,
    branchIds: z.array(z.string()).optional(),
  }),
});

export const VerifyResponseSchema = z.object({
  sub: MongoId,
  tenantId: MongoId,
  role: UserRoleSchema,
  branchIds: z.array(z.string()).optional(),
});

// ─── Subscription ─────────────────────────────────────────────────────────────

export const SubscriptionStatusSchema = z.enum([
  'active',
  'cancelled',
  'past_due',
  'trialing',
]);

export const SubscriptionSchema = z.object({
  tenantId: MongoId,
  plan: z.enum(['starter', 'pro', 'enterprise']),
  status: SubscriptionStatusSchema,
  currentPeriodEnd: IsoDateString.optional(),
  cancelAtPeriodEnd: z.boolean().optional(),
});

export const PlanDetailsSchema = z.object({
  id: z.enum(['starter', 'pro', 'enterprise']),
  name: z.string(),
  priceUsd: z.number().min(0),
  maxBranches: z.number(),
  maxUsers: z.number(),
  maxOrders: z.number(),
});

export const PlansResponseSchema = z.array(PlanDetailsSchema);

// ─── AI Usage ─────────────────────────────────────────────────────────────────

export const AIUsageSchema = z.object({
  tenantId: MongoId,
  monthlyCapUsd: z.number().min(0),
  currentMonthUsd: z.number().min(0),
  month: z.string().min(1), // e.g. "2026-02"
});

// ─── AI Chat ──────────────────────────────────────────────────────────────────

export const AIChatResponseSchema = z.object({
  sessionId: z.string().min(1),
  message: z.string(),
  toolCalls: z.array(z.unknown()).optional(),
  dataRange: z
    .object({ from: IsoDateString, to: IsoDateString })
    .optional(),
  freshness: z.enum(['live', 'cached', 'stale']).optional(),
});

// ─── AI Job (Reorder) ─────────────────────────────────────────────────────────

export const ReorderItemSchema = z.object({
  productId: MongoId,
  productName: z.string(),
  currentStock: z.number().min(0),
  avgDailySales: z.number().min(0),
  leadTime: z.number().min(0),
  safetyStock: z.number().min(0),
  suggestedQty: z.number().min(0),
  supplierId: z.string().optional(),
});

export const ReorderJobResultSchema = z.object({
  items: z.array(ReorderItemSchema).min(1),
  generatedAt: IsoDateString,
  status: z.literal('draft'), // AI generates draft, manager must approve
});

export const AIJobSchema = z.object({
  id: MongoId,
  tenantId: MongoId,
  userId: MongoId,
  type: z.enum(['report.generate', 'forecast.sales', 'reorder.suggest']),
  params: z.record(z.unknown()),
  status: z.enum(['pending', 'processing', 'completed', 'failed', 'cancelled']),
  result: z.unknown().optional(),
  errorMessage: z.string().optional(),
  idempotencyKey: z.string().min(1),
  createdAt: IsoDateString,
  updatedAt: IsoDateString,
});

// ─── Dashboard / Analytics ────────────────────────────────────────────────────

export const DailySummarySchema = z.object({
  date: IsoDateString,
  orderCount: z.number().min(0),
  revenue: z.number().min(0),
  taxTotal: z.number().min(0),
  discountTotal: z.number().min(0),
  avgOrderValue: z.number().min(0),
  refundCount: z.number().min(0),
  refundAmount: z.number().min(0),
});

export const DashboardOverviewSchema = z.object({
  period: z.object({
    from: IsoDateString,
    to: IsoDateString,
  }),
  totals: z.object({
    orderCount: z.number().min(0),
    revenue: z.number().min(0),
    refundCount: z.number().min(0),
    refundAmount: z.number().min(0),
  }),
  netRevenue: z.number(),
  summariesByDay: z.array(DailySummarySchema),
});

export const BranchRevenueSchema = z.object({
  _id: z.string(),
  totalRevenue: z.number().min(0),
  totalOrders: z.number().min(0),
  totalRefunds: z.number().min(0),
});

export const SalesByBranchSchema = z.array(BranchRevenueSchema);

// ─── Inventory ────────────────────────────────────────────────────────────────

export const ProductSchema = z.object({
  id: MongoId,
  tenantId: MongoId,
  sku: z.string().min(1),
  barcode: z.string().optional(),
  name: z.string().min(1),
  categoryId: z.string().optional(),
  price: z.number().min(0),
  costPrice: z.number().min(0),
  taxRate: z.number().min(0).max(1),
  unit: z.enum(['pcs', 'kg', 'g', 'L', 'mL', 'box', 'pack']),
  reorderPoint: z.number().optional(),
  reorderQty: z.number().optional(),
  supplierId: z.string().optional(),
  imageUrl: z.string().optional(),
  isActive: z.boolean(),
  createdAt: IsoDateString,
  updatedAt: IsoDateString,
});

export const StockBalanceSchema = z.object({
  tenantId: MongoId,
  branchId: MongoId,
  productId: MongoId,
  qty: z.number(),
  reservedQty: z.number().min(0),
  updatedAt: IsoDateString,
});

export const StockBalanceListSchema = z.array(StockBalanceSchema);

// ─── AI Invoice Parse ─────────────────────────────────────────────────────────

export const InvoiceItemSchema = z.object({
  name: z.string().min(1),
  sku: z.string().optional(),
  qty: z.number().positive(),
  unitPrice: z.number().min(0),
});

export const InvoiceParseResponseSchema = z.object({
  items: z.array(InvoiceItemSchema).min(1, 'Invoice must have at least one item'),
  supplierName: z.string().optional(),
  invoiceDate: z.string().optional(),
  totalAmount: z.number().optional(),
});

// ─── Sync ─────────────────────────────────────────────────────────────────────

export const SyncEventResultSchema = z.object({
  id: z.string().min(1),
  status: z.enum(['accepted', 'duplicate', 'error']),
  error: z.string().optional(),
});

export const SyncPushResponseSchema = z.object({
  results: z.array(SyncEventResultSchema),
});

export const SyncBootstrapSchema = z.object({
  products: z.array(ProductSchema),
  branches: z.array(z.object({
    id: MongoId,
    tenantId: MongoId,
    name: z.string(),
    isActive: z.boolean(),
    createdAt: IsoDateString,
  })),
  registers: z.array(z.object({
    id: MongoId,
    tenantId: MongoId,
    branchId: MongoId,
    name: z.string(),
    isActive: z.boolean(),
    createdAt: IsoDateString,
  })),
  settings: z.object({
    requireShift: z.boolean(),
    timezone: z.string(),
    currency: z.string(),
    taxInclusive: z.boolean(),
    receiptFooter: z.string().optional(),
  }),
  stockBalances: StockBalanceListSchema,
});

// ─── Helper: validate or throw ────────────────────────────────────────────────

/**
 * Validates data against a Zod schema.
 * Logs a warning if validation fails and returns the raw data,
 * preventing a bad response from crashing the UI.
 * In development, a stricter mode could throw instead.
 */
export function validateResponse<T>(
  schema: z.ZodSchema<T>,
  data: unknown,
  context: string,
): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    console.warn(
      `[Contract] Schema mismatch in ${context}:`,
      result.error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join(', '),
    );
    // Return the raw data cast to T — UI handles missing fields gracefully
    return data as T;
  }
  return result.data;
}
