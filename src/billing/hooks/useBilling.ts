import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { BillingService } from '../services/billingService';
import { AIService } from '@/ai/services/aiService';

export function useSubscription() {
  return useQuery({
    queryKey: ['billing', 'subscription'],
    queryFn: () => BillingService.getSubscription(),
    staleTime: 5 * 60_000,
  });
}

export function usePlans() {
  return useQuery({
    queryKey: ['billing', 'plans'],
    queryFn: () => BillingService.getPlans(),
    staleTime: 60 * 60_000, // 1 hour — plans rarely change
  });
}

export function useAIUsage() {
  return useQuery({
    queryKey: ['ai', 'usage'],
    queryFn: () => AIService.getUsage(),
    staleTime: 60_000,
    refetchInterval: 60_000,
  });
}

export function useUpdateSubscription() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (plan: string) => BillingService.updateSubscription(plan),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['billing', 'subscription'] });
    },
  });
}
