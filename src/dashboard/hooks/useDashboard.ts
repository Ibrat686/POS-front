import { useQuery } from '@tanstack/react-query';
import { AnalyticsService } from '../services/analyticsService';

export function useDashboardOverview() {
  return useQuery({
    queryKey: ['dashboard', 'overview'],
    queryFn: () => AnalyticsService.getDashboardOverview(),
    staleTime: 5 * 60_000, // 5 min
    refetchInterval: 5 * 60_000,
  });
}

export function useSalesSummary(params?: { branchId?: string; from?: string; to?: string }) {
  return useQuery({
    queryKey: ['analytics', 'summary', params],
    queryFn: () => AnalyticsService.getSalesSummary(params),
    staleTime: 5 * 60_000,
  });
}

export function useSalesByBranch(params?: { from?: string; to?: string }) {
  return useQuery({
    queryKey: ['analytics', 'by-branch', params],
    queryFn: () => AnalyticsService.getSalesByBranch(params),
    staleTime: 5 * 60_000,
  });
}
