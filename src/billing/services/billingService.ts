import { apiGet, apiPost } from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';
import {
  SubscriptionSchema,
  PlansResponseSchema,
  AIUsageSchema,
  validateResponse,
} from '@/components/schemas/apiSchemas';
import type { Subscription, PlanDetails, AIUsage } from '@/types/domain';

export const BillingService = {
  async getSubscription(): Promise<Subscription> {
    const raw = await apiGet<unknown>(ENDPOINTS.BILLING.SUBSCRIPTION);
    return validateResponse(SubscriptionSchema, raw, 'getSubscription') as Subscription;
  },

  async getPlans(): Promise<PlanDetails[]> {
    const raw = await apiGet<unknown>(ENDPOINTS.BILLING.PLANS);
    return validateResponse(PlansResponseSchema, raw, 'getPlans') as PlanDetails[];
  },

  async updateSubscription(plan: string): Promise<{ message: string }> {
    return apiPost<{ message: string }>(
      ENDPOINTS.BILLING.UPDATE_SUBSCRIPTION,
      { plan },
    );
  },
};
