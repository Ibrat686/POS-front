import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { SalesService } from '../services/salesService';
import { useShiftStore } from '@/store/shiftStore';
import { SyncEngine } from '@/sync/engine';
import { syncEventKey } from '@/utils/idempotency';
import { useNetInfo } from '@/hooks/useNetInfo';
import type { OpenShiftRequest, CloseShiftRequest } from '@/types/api';

const QK = {
  activeShift: (branchId: string) => ['shifts', 'active', branchId],
  shifts: (branchId?: string) => ['shifts', branchId],
};

export function useActiveShift(branchId: string) {
  const { setActiveShift } = useShiftStore();
  const { isConnected } = useNetInfo();
  const storeShift = useShiftStore(s => s.activeShift);

  const query = useQuery({
    queryKey: QK.activeShift(branchId),
    queryFn: async () => {
      const shift = await SalesService.getActiveShift(branchId);
      setActiveShift(shift);
      return shift;
    },
    enabled: !!branchId && isConnected,
    staleTime: 60_000,
    initialData: storeShift ?? undefined,
  });

  return {
    shift: query.data ?? storeShift,
    isLoading: query.isLoading,
    error: query.error,
  };
}

export function useOpenShift() {
  const { setActiveShift } = useShiftStore();
  const { isConnected } = useNetInfo();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (data: OpenShiftRequest) => {
      if (!isConnected) {
        throw new Error('Cannot open shift while offline');
      }
      return SalesService.openShift(data);
    },
    onSuccess: (shift) => {
      setActiveShift(shift);
      qc.invalidateQueries({ queryKey: QK.activeShift(shift.branchId) });
    },
  });
}

export function useCloseShift() {
  const { clearShift, activeBranchId } = useShiftStore();
  const { isConnected } = useNetInfo();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ shiftId, data }: { shiftId: string; data: CloseShiftRequest }) => {
      if (!isConnected) {
        // Queue offline close event
        const key = syncEventKey(SyncEngine.getDeviceId(), 'shift.close');
        SyncEngine.enqueueEvent('shift.close', { shiftId, ...data }, key, activeBranchId ?? '');
        return null;
      }
      return SalesService.closeShift(shiftId, data);
    },
    onSuccess: (shift) => {
      clearShift();
      if (activeBranchId) {
        qc.invalidateQueries({ queryKey: QK.activeShift(activeBranchId) });
      }
      return shift;
    },
  });
}
