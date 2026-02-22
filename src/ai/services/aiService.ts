import { apiGet, apiPost, apiDelete } from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';
import type {
  AIChatRequest,
  AIChatResponseData,
  CreateAIJobRequest,
} from '@/types/api';
import type { AISession, AIJob, AIUsage } from '@/types/domain';

export const AIService = {
  async chat(data: AIChatRequest): Promise<AIChatResponseData> {
    return apiPost<AIChatResponseData>(ENDPOINTS.AI.CHAT, data);
  },

  async getSessions(): Promise<AISession[]> {
    return apiGet<AISession[]>(ENDPOINTS.AI.SESSIONS);
  },

  async deleteSession(id: string): Promise<{ deleted: boolean }> {
    return apiDelete<{ deleted: boolean }>(ENDPOINTS.AI.DELETE_SESSION(id));
  },

  async createJob(data: CreateAIJobRequest): Promise<AIJob> {
    return apiPost<AIJob>(ENDPOINTS.AI.JOBS, data);
  },

  async getJobs(status?: string): Promise<AIJob[]> {
    return apiGet<AIJob[]>(ENDPOINTS.AI.JOBS, status ? { status } : undefined);
  },

  async getJob(id: string): Promise<AIJob> {
    return apiGet<AIJob>(ENDPOINTS.AI.JOB_BY_ID(id));
  },

  async cancelJob(id: string): Promise<{ cancelled: boolean }> {
    return apiDelete<{ cancelled: boolean }>(ENDPOINTS.AI.CANCEL_JOB(id));
  },

  async getUsage(): Promise<AIUsage> {
    return apiGet<AIUsage>(ENDPOINTS.AI.USAGE);
  },

  async updateBudget(monthlyCapUsd: number): Promise<{ updated: boolean; monthlyCapUsd: number }> {
    return apiPost<{ updated: boolean; monthlyCapUsd: number }>(
      ENDPOINTS.AI.UPDATE_BUDGET,
      { monthlyCapUsd },
    );
  },
};
