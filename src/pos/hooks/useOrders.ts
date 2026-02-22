import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { SalesService } from '../services/salesService';
import { useCartStore } from '@/store/cartStore';
import { useShiftStore } from '@/store/shiftStore';
import { SyncEngine } from '@/sync/engine';
import { generateIdempotencyKey, orderIdempotencyKey } from '@/utils/idempotency';
import { useNetInfo } from '@/hooks/useNetInfo';
import { OrderResponseSchema } from '../schemas';
import type { Order } from '@/types/domain';

const QK = {
  orders: (branchId?: string) => ['orders', branchId],
  order: (id: string) => ['orders', id],
};

export function useCreateOrder() {
  const cart = useCartStore();
  const { activeShift, activeBranchId, activeRegisterId } = useShiftStore();
  const { isConnected } = useNetInfo();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (): Promise<Order | null> => {
      if (!activeBranchId) throw new Error('No active branch selected');
      if (!activeShift) throw new Error('No active shift. Please open a shift first.');
      if (cart.items.length === 0) throw new Error('Cart is empty');

      const idempotencyKey = orderIdempotencyKey(SyncEngine.getDeviceId());

      const orderPayload = {
        branchId: activeBranchId,
        shiftId: activeShift.id,
        registerId: activeRegisterId ?? undefined,
        items: cart.items.map(i => ({
          productId: i.productId,
          sku: i.sku,
          name: i.name,
          qty: i.qty,
          unitPrice: i.unitPrice,
          discount: i.discount,
          taxRate: i.taxRate,
        })),
        paymentMethod: cart.paymentMethod,
        paymentSplits: cart.paymentSplits.length > 0 ? cart.paymentSplits : undefined,
        note: cart.note || undefined,
      };

      if (!isConnected) {
        // Queue for offline sync — no immediate server response
        SyncEngine.enqueueEvent('order.create', { ...orderPayload, idempotencyKey }, idempotencyKey, activeBranchId);
        return null;
      }

      const order = await SalesService.createOrder(orderPayload, idempotencyKey);

      // Validate contract
      const parsed = OrderResponseSchema.safeParse(order);
      if (!parsed.success) {
        console.warn('[useCreateOrder] Contract mismatch:', parsed.error.issues);
      }

      return order;
    },
    onSuccess: (order) => {
      useCartStore.getState().clearCart();
      if (order) {
        qc.invalidateQueries({ queryKey: QK.orders(activeBranchId ?? undefined) });
      }
    },
  });
}

export function useRefundOrder() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ orderId, reason }: { orderId: string; reason?: string }) => {
      const idempotencyKey = generateIdempotencyKey();
      return SalesService.refundOrder(orderId, { reason }, idempotencyKey);
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: QK.order(vars.orderId) });
      qc.invalidateQueries({ queryKey: ['orders'] });
    },
  });
}

export function useOrders(params?: { branchId?: string; shiftId?: string; page?: number }) {
  return useQuery({
    queryKey: QK.orders(params?.branchId),
    queryFn: () => SalesService.getOrders(params),
    staleTime: 30_000,
  });
}

export function useOrder(orderId: string) {
  return useQuery({
    queryKey: QK.order(orderId),
    queryFn: () => SalesService.getOrderById(orderId),
    enabled: !!orderId,
    staleTime: 60_000,
  });
}
