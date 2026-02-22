import type { SyncEvent, SyncEventResult, SyncBootstrapData } from '@/types/domain';

export type { SyncEvent, SyncEventResult, SyncBootstrapData };

export interface QueuedEvent extends SyncEvent {
  queuedAt: number;
  attempts: number;
  lastError?: string;
}

export interface SyncPushResponse {
  results: SyncEventResult[];
}

export interface SyncPullResponse {
  events: Array<{
    id: string;
    type: string;
    tenantId: string;
    branchId: string;
    deviceId: string;
    payload: Record<string, unknown>;
    seq: number;
    status: 'replayed';
    clientTs: string;
    serverTs: string;
  }>;
  lastSeq: number;
}
