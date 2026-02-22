import { apiGet } from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';
import {
  DashboardOverviewSchema,
  SalesByBranchSchema,
  validateResponse,
} from '@/components/schemas/apiSchemas';
import type { DashboardOverview, DailySummary, BranchRevenue } from '@/types/domain';

export const AnalyticsService = {
  async getDashboardOverview(): Promise<DashboardOverview> {
    const raw = await apiGet<unknown>(ENDPOINTS.ANALYTICS.DASHBOARD_OVERVIEW);
    return validateResponse(DashboardOverviewSchema, raw, 'getDashboardOverview') as DashboardOverview;
  },

  async getSalesSummary(params?: {
    branchId?: string;
    from?: string;
    to?: string;
  }): Promise<DailySummary[]> {
    return apiGet<DailySummary[]>(
      ENDPOINTS.ANALYTICS.SALES_SUMMARY,
      params as Record<string, unknown>,
    );
  },

  async getSalesByBranch(params?: {
    from?: string;
    to?: string;
  }): Promise<BranchRevenue[]> {
    const raw = await apiGet<unknown>(
      ENDPOINTS.ANALYTICS.SALES_BY_BRANCH,
      params as Record<string, unknown>,
    );
    return validateResponse(SalesByBranchSchema, raw, 'getSalesByBranch') as BranchRevenue[];
  },
};
