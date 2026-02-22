import { apiGet, apiPost } from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';
import type {
  CreateOrderRequest,
  OpenShiftRequest,
  CloseShiftRequest,
  RefundOrderRequest,
} from '@/types/api';
import type { Order, Shift, PaginatedResult } from '@/types/domain';

export const SalesService = {
  // ─── Orders ────────────────────────────────────────────────────────────────

  async createOrder(data: CreateOrderRequest, idempotencyKey: string): Promise<Order> {
    return apiPost<Order>(ENDPOINTS.ORDERS.CREATE, data, idempotencyKey);
  },

  async getOrders(params?: {
    branchId?: string;
    shiftId?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<Order>> {
    return apiGet<PaginatedResult<Order>>(ENDPOINTS.ORDERS.LIST, params as Record<string, unknown>);
  },

  async getOrderById(orderId: string): Promise<Order> {
    return apiGet<Order>(ENDPOINTS.ORDERS.BY_ID(orderId));
  },

  async refundOrder(orderId: string, data: RefundOrderRequest, idempotencyKey: string): Promise<Order> {
    return apiPost<Order>(ENDPOINTS.ORDERS.REFUND(orderId), data, idempotencyKey);
  },

  // ─── Shifts ────────────────────────────────────────────────────────────────

  async openShift(data: OpenShiftRequest): Promise<Shift> {
    return apiPost<Shift>(ENDPOINTS.SHIFTS.CREATE, data);
  },

  async getActiveShift(branchId: string): Promise<Shift | null> {
    try {
      return await apiGet<Shift>(ENDPOINTS.SHIFTS.ACTIVE, { branchId });
    } catch (e: unknown) {
      const err = e as { response?: { status?: number } };
      if (err?.response?.status === 404) return null;
      throw e;
    }
  },

  async getShifts(params?: {
    branchId?: string;
    isOpen?: boolean;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<Shift>> {
    const query = params
      ? {
          ...params,
          isOpen: params.isOpen !== undefined ? String(params.isOpen) : undefined,
        }
      : {};
    return apiGet<PaginatedResult<Shift>>(ENDPOINTS.SHIFTS.LIST, query as Record<string, unknown>);
  },

  async closeShift(shiftId: string, data: CloseShiftRequest): Promise<Shift> {
    return apiPost<Shift>(ENDPOINTS.SHIFTS.CLOSE(shiftId), data);
  },
};
