// ─── Domain Types (mirror backend models) ────────────────────────────────────

export type UserRole = 'super_admin' | 'tenant_admin' | 'manager' | 'cashier' | 'analyst';

// Mobile-friendly role aliases
export type AppRole = 'owner' | 'manager' | 'seller' | 'inventory';

export const BACKEND_TO_APP_ROLE: Record<UserRole, AppRole | 'super_admin'> = {
  super_admin: 'super_admin',
  tenant_admin: 'owner',
  manager: 'manager',
  cashier: 'seller',
  analyst: 'inventory',
};

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  tenantId: string;
  branchIds?: string[];
}

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  plan: 'starter' | 'pro' | 'enterprise';
  status: 'active' | 'suspended' | 'trial';
  settings?: TenantSettings;
  createdAt: string;
}

export interface TenantSettings {
  requireShift: boolean;
  timezone: string;
  currency: string;
  taxInclusive: boolean;
  receiptFooter?: string;
}

export interface Branch {
  id: string;
  tenantId: string;
  name: string;
  address?: string;
  phone?: string;
  isActive: boolean;
  createdAt: string;
}

export interface Register {
  id: string;
  tenantId: string;
  branchId: string;
  name: string;
  isActive: boolean;
  createdAt: string;
}

// ─── Product ─────────────────────────────────────────────────────────────────

export type ProductUnit = 'pcs' | 'kg' | 'g' | 'L' | 'mL' | 'box' | 'pack';

export interface Product {
  id: string;
  tenantId: string;
  sku: string;
  barcode?: string;
  name: string;
  categoryId?: string;
  price: number;
  costPrice: number;
  taxRate: number;
  unit: ProductUnit;
  reorderPoint?: number;
  reorderQty?: number;
  supplierId?: string;
  imageUrl?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StockBalance {
  tenantId: string;
  branchId: string;
  productId: string;
  qty: number;
  reservedQty: number;
  updatedAt: string;
}

export type MovementType =
  | 'sale'
  | 'return'
  | 'purchase'
  | 'adjustment'
  | 'transfer_in'
  | 'transfer_out'
  | 'write_off';

export interface StockMovement {
  id: string;
  tenantId: string;
  branchId: string;
  productId: string;
  type: MovementType;
  qty: number;
  referenceId?: string;
  referenceType?: string;
  note?: string;
  createdAt: string;
  createdBy: string;
}

// ─── Orders / POS ────────────────────────────────────────────────────────────

export type PaymentMethod = 'cash' | 'card' | 'transfer' | 'mixed';
export type OrderStatus = 'paid' | 'refunded' | 'cancelled';

export interface OrderItem {
  productId: string;
  sku: string;
  name: string;
  qty: number;
  unitPrice: number;
  discount: number;
  taxRate: number;
  lineTotal: number;
}

export interface PaymentSplit {
  method: 'cash' | 'card' | 'transfer';
  amount: number;
}

export interface Order {
  id: string;
  tenantId: string;
  branchId: string;
  shiftId?: string;
  registerId?: string;
  cashierId: string;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  grandTotal: number;
  paymentMethod: PaymentMethod;
  paymentSplits?: PaymentSplit[];
  paidAt: string;
  idempotencyKey: string;
  receiptNumber?: string;
  note?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Shifts ──────────────────────────────────────────────────────────────────

export interface Shift {
  id: string;
  tenantId: string;
  branchId: string;
  registerId?: string;
  cashierId: string;
  openedAt: string;
  closedAt?: string;
  openingCash: number;
  closingCash?: number;
  expectedCash?: number;
  variance?: number;
  isOpen: boolean;
  orderCount: number;
  totalSales: number;
}

// ─── Billing ─────────────────────────────────────────────────────────────────

export type SubscriptionPlan = 'starter' | 'pro' | 'enterprise';
export type SubscriptionStatus = 'active' | 'cancelled' | 'past_due' | 'trialing';

export interface Subscription {
  tenantId: string;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
}

export interface PlanDetails {
  id: SubscriptionPlan;
  name: string;
  priceUsd: number;
  maxBranches: number;
  maxUsers: number;
  maxOrders: number;
}

// ─── AI ──────────────────────────────────────────────────────────────────────

export type AIMode = 'analytics' | 'inventory' | 'cashier' | 'admin';
export type AIJobType = 'report.generate' | 'forecast.sales' | 'reorder.suggest';
export type AIJobStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';

export interface AIMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface AISession {
  id: string;
  tenantId: string;
  userId: string;
  mode: AIMode;
  messages: AIMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface AIJob {
  id: string;
  tenantId: string;
  userId: string;
  type: AIJobType;
  params: Record<string, unknown>;
  status: AIJobStatus;
  result?: unknown;
  errorMessage?: string;
  idempotencyKey: string;
  createdAt: string;
  updatedAt: string;
}

export interface AIUsage {
  tenantId: string;
  monthlyCapUsd: number;
  currentMonthUsd: number;
  month: string;
}

// ─── Analytics ───────────────────────────────────────────────────────────────

export interface DailySummary {
  tenantId: string;
  branchId?: string;
  date: string;
  orderCount: number;
  revenue: number;
  taxTotal: number;
  discountTotal: number;
  avgOrderValue: number;
  refundCount: number;
  refundAmount: number;
}

export interface DashboardOverview {
  period: { from: string; to: string };
  totals: {
    orderCount: number;
    revenue: number;
    refundCount: number;
    refundAmount: number;
  };
  netRevenue: number;
  summariesByDay: DailySummary[];
}

export interface BranchRevenue {
  _id: string;
  totalRevenue: number;
  totalOrders: number;
  totalRefunds: number;
}

// ─── Sync ────────────────────────────────────────────────────────────────────

export type SyncEventType =
  | 'order.create'
  | 'order.pay'
  | 'order.cancel'
  | 'shift.open'
  | 'shift.close'
  | 'stock.adjustment';

export interface SyncEvent {
  id: string;
  type: SyncEventType;
  tenantId: string;
  branchId: string;
  deviceId: string;
  payload: Record<string, unknown>;
  clientTs: string;
  idempotencyKey: string;
}

export interface SyncEventResult {
  id: string;
  status: 'accepted' | 'duplicate' | 'error';
  error?: string;
}

export interface SyncBootstrapData {
  products: Product[];
  branches: Branch[];
  registers: Register[];
  settings: TenantSettings;
  stockBalances: StockBalance[];
}

// ─── Cart (local state) ───────────────────────────────────────────────────────

export interface CartItem {
  productId: string;
  sku: string;
  name: string;
  qty: number;
  unitPrice: number;
  discount: number;
  taxRate: number;
}

export interface Cart {
  items: CartItem[];
  note?: string;
  paymentMethod: PaymentMethod;
  paymentSplits?: PaymentSplit[];
}
