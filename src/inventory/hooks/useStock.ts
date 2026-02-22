import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { InventoryService } from '../services/inventoryService';
import { SyncEngine } from '@/sync/engine';
import { syncEventKey } from '@/utils/idempotency';
import { useShiftStore } from '@/store/shiftStore';
import { useNetInfo } from '@/hooks/useNetInfo';
import type { StockAdjustmentRequest } from '@/types/api';

const QK = {
  stock: (branchId?: string) => ['stock', branchId],
};

export function useStockBalances(branchId?: string) {
  return useQuery({
    queryKey: QK.stock(branchId),
    queryFn: () => InventoryService.getStockBalances({ branchId }),
    staleTime: 30_000,
    enabled: !!branchId,
  });
}

export function useAdjustStock() {
  const qc = useQueryClient();
  const { activeBranchId } = useShiftStore();
  const { isConnected } = useNetInfo();

  return useMutation({
    mutationFn: async (data: StockAdjustmentRequest) => {
      if (!isConnected) {
        const key = syncEventKey(SyncEngine.getDeviceId(), 'stock.adjustment');
        SyncEngine.enqueueEvent(
          'stock.adjustment',
          { ...data },
          key,
          data.branchId,
        );
        return null;
      }
      return InventoryService.adjustStock(data);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QK.stock(activeBranchId ?? undefined) });
    },
  });
}
