// ─── API Response Envelope ────────────────────────────────────────────────────

export interface ApiSuccess<T> {
  success: true;
  data: T;
}

export interface ApiError {
  success: false;
  error: string;
  code?: string;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

export interface LoginRequest {
  email: string;
  password: string;
  deviceId?: string;
  deviceName?: string;
}

export interface LoginResponseData {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: {
    id: string;
    email: string;
    name: string;
    role: string;
    tenantId: string;
  };
}

export interface RefreshRequest {
  refreshToken: string;
}

export interface RefreshResponseData {
  accessToken: string;
  expiresIn: number;
}

export interface LogoutRequest {
  refreshToken: string;
}

export interface VerifyResponseData {
  sub: string;
  tenantId: string;
  role: string;
  branchIds: string[];
}

// ─── Order Requests ───────────────────────────────────────────────────────────

export interface CreateOrderItemRequest {
  productId: string;
  sku: string;
  name: string;
  qty: number;
  unitPrice: number;
  discount?: number;
  taxRate?: number;
}

export interface CreateOrderRequest {
  branchId: string;
  shiftId?: string;
  registerId?: string;
  items: CreateOrderItemRequest[];
  paymentMethod: 'cash' | 'card' | 'transfer' | 'mixed';
  paymentSplits?: Array<{ method: 'cash' | 'card' | 'transfer'; amount: number }>;
  note?: string;
}

export interface RefundOrderRequest {
  reason?: string;
}

// ─── Shift Requests ───────────────────────────────────────────────────────────

export interface OpenShiftRequest {
  branchId: string;
  registerId?: string;
  openingCash: number;
}

export interface CloseShiftRequest {
  closingCash: number;
}

// ─── Stock Requests ───────────────────────────────────────────────────────────

export interface StockAdjustmentRequest {
  branchId: string;
  productId: string;
  qty: number;
  type: 'adjustment' | 'purchase' | 'write_off' | 'transfer_in' | 'transfer_out';
  note?: string;
}

// ─── Product Requests ─────────────────────────────────────────────────────────

export interface CreateProductRequest {
  name: string;
  sku: string;
  barcode?: string;
  categoryId?: string;
  price: number;
  costPrice: number;
  taxRate: number;
  unit: 'pcs' | 'kg' | 'g' | 'L' | 'mL' | 'box' | 'pack';
  reorderPoint?: number;
  reorderQty?: number;
  isActive?: boolean;
}

export interface UpdateProductRequest {
  name?: string;
  price?: number;
  costPrice?: number;
  taxRate?: number;
  isActive?: boolean;
  reorderPoint?: number;
  reorderQty?: number;
}

// ─── AI Requests ──────────────────────────────────────────────────────────────

export interface AIChatRequest {
  message: string;
  sessionId?: string;
  mode: 'analytics' | 'inventory' | 'cashier' | 'admin';
  contextScopes?: string[];
}

export interface AIChatResponseData {
  sessionId: string;
  message: string;
  toolCalls?: Array<{
    id: string;
    name: string;
    input: Record<string, unknown>;
    output?: unknown;
  }>;
}

export interface CreateAIJobRequest {
  type: 'report.generate' | 'forecast.sales' | 'reorder.suggest';
  params: Record<string, unknown>;
  idempotencyKey: string;
}

// ─── Sync Requests ────────────────────────────────────────────────────────────

export interface BootstrapRequest {
  branchId: string;
}

export interface PushEventsRequest {
  events: Array<{
    id: string;
    type: string;
    tenantId: string;
    branchId: string;
    deviceId: string;
    payload: Record<string, unknown>;
    clientTs: string;
    idempotencyKey: string;
  }>;
}

export interface PullEventsQuery {
  branchId: string;
  deviceId: string;
  lastSeq: number;
}

export interface PullEventsResponseData {
  events: Array<{
    id: string;
    type: string;
    tenantId: string;
    branchId: string;
    deviceId: string;
    payload: Record<string, unknown>;
    seq: number;
    status: 'replayed';
    clientTs: string;
    serverTs: string;
  }>;
  lastSeq: number;
}
