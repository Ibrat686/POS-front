import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { InventoryService } from '../services/inventoryService';
import type { UpdateProductRequest } from '@/types/api';

const QK = {
  products: (params?: object) => ['products', params],
  product: (id: string) => ['products', id],
};

export function useProducts(params?: {
  search?: string;
  categoryId?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
}) {
  return useQuery({
    queryKey: QK.products(params),
    queryFn: () => InventoryService.getProducts(params),
    staleTime: 60_000,
  });
}

export function useProduct(productId: string) {
  return useQuery({
    queryKey: QK.product(productId),
    queryFn: () => InventoryService.getProduct(productId),
    enabled: !!productId,
  });
}

export function useUpdateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateProductRequest }) =>
      InventoryService.updateProduct(id, data),
    onSuccess: (product) => {
      qc.invalidateQueries({ queryKey: QK.product(product.id) });
      qc.invalidateQueries({ queryKey: ['products'] });
    },
  });
}
