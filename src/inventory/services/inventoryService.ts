import { apiGet, apiPost, apiPatch } from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';
import type {
  CreateProductRequest,
  UpdateProductRequest,
  StockAdjustmentRequest,
} from '@/types/api';
import type { Product, StockBalance, StockMovement, PaginatedResult } from '@/types/domain';

export const InventoryService = {
  // ─── Products ──────────────────────────────────────────────────────────────

  async getProducts(params?: {
    search?: string;
    categoryId?: string;
    isActive?: boolean;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<Product>> {
    const q = params ? {
      ...params,
      isActive: params.isActive !== undefined ? String(params.isActive) : undefined,
    } : {};
    return apiGet<PaginatedResult<Product>>(ENDPOINTS.PRODUCTS.LIST, q as Record<string, unknown>);
  },

  async getProduct(productId: string): Promise<Product> {
    return apiGet<Product>(ENDPOINTS.PRODUCTS.BY_ID(productId));
  },

  async createProduct(data: CreateProductRequest): Promise<Product> {
    return apiPost<Product>(ENDPOINTS.PRODUCTS.CREATE, data);
  },

  async updateProduct(productId: string, data: UpdateProductRequest): Promise<Product> {
    return apiPatch<Product>(ENDPOINTS.PRODUCTS.UPDATE(productId), data);
  },

  // ─── Stock ─────────────────────────────────────────────────────────────────

  async getStockBalances(params?: {
    branchId?: string;
    lowStockOnly?: boolean;
    productIds?: string[];
  }): Promise<StockBalance[]> {
    const q: Record<string, unknown> = {};
    if (params?.branchId) q['branchId'] = params.branchId;
    if (params?.lowStockOnly) q['lowStockOnly'] = 'true';
    if (params?.productIds) q['productIds'] = params.productIds.join(',');
    return apiGet<StockBalance[]>(ENDPOINTS.STOCK.BALANCES, q);
  },

  async adjustStock(data: StockAdjustmentRequest): Promise<StockMovement> {
    return apiPost<StockMovement>(ENDPOINTS.STOCK.ADJUST, data);
  },

  async recalculateStock(branchId: string, productId: string): Promise<{ qty: number }> {
    return apiPost<{ qty: number }>(ENDPOINTS.STOCK.RECALCULATE, { branchId, productId });
  },
};
