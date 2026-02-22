import { z } from 'zod';

export const OpenShiftSchema = z.object({
  branchId: z.string().min(1, 'Branch is required'),
  registerId: z.string().optional(),
  openingCash: z.number().min(0, 'Opening cash must be non-negative'),
});

export const CloseShiftSchema = z.object({
  closingCash: z.number().min(0, 'Closing cash must be non-negative'),
});

export const CartItemSchema = z.object({
  productId: z.string().min(1),
  sku: z.string().min(1),
  name: z.string().min(1),
  qty: z.number().positive(),
  unitPrice: z.number().min(0),
  discount: z.number().min(0),
  taxRate: z.number().min(0).max(1),
});

export const CreateOrderSchema = z.object({
  branchId: z.string().min(1),
  shiftId: z.string().optional(),
  items: z.array(CartItemSchema).min(1, 'Cart cannot be empty'),
  paymentMethod: z.enum(['cash', 'card', 'transfer', 'mixed']),
  paymentSplits: z
    .array(z.object({ method: z.enum(['cash', 'card', 'transfer']), amount: z.number().positive() }))
    .optional(),
  note: z.string().max(500).optional(),
});

export const RefundSchema = z.object({
  reason: z.string().max(500).optional(),
});

// Contract validation for Order response
export const OrderResponseSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  branchId: z.string(),
  cashierId: z.string(),
  status: z.enum(['paid', 'refunded', 'cancelled']),
  items: z.array(z.object({
    productId: z.string(),
    sku: z.string(),
    name: z.string(),
    qty: z.number(),
    unitPrice: z.number(),
    discount: z.number(),
    taxRate: z.number(),
    lineTotal: z.number(),
  })),
  subtotal: z.number(),
  discountTotal: z.number(),
  taxTotal: z.number(),
  grandTotal: z.number(),
  paymentMethod: z.enum(['cash', 'card', 'transfer', 'mixed']),
  paidAt: z.string(),
  idempotencyKey: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
