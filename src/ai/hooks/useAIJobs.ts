import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AIService } from '../services/aiService';
import { generateIdempotencyKey } from '@/utils/idempotency';
import type { AIJobType } from '@/types/domain';

export function useAIJobs(status?: string) {
  return useQuery({
    queryKey: ['ai', 'jobs', status],
    queryFn: () => AIService.getJobs(status),
    staleTime: 15_000,
    refetchInterval: 15_000,
  });
}

export function useAIJob(id: string) {
  return useQuery({
    queryKey: ['ai', 'jobs', id],
    queryFn: () => AIService.getJob(id),
    enabled: !!id,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      // Poll while pending or processing
      return status === 'pending' || status === 'processing' ? 5_000 : false;
    },
  });
}

export function useCreateAIJob() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      type,
      params,
    }: {
      type: AIJobType;
      params: Record<string, unknown>;
    }) =>
      AIService.createJob({
        type,
        params,
        idempotencyKey: generateIdempotencyKey(),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ai', 'jobs'] });
    },
  });
}

export function useCancelAIJob() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => AIService.cancelJob(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ai', 'jobs'] });
    },
  });
}
