import { create } from 'zustand';
import type { SyncEvent } from '@/types/domain';
import { STORAGE_KEYS, storageGet, storageSet, storageGetNumber, storageSetNumber } from '@/utils/storage';

export type SyncStatus = 'idle' | 'syncing' | 'error' | 'offline';

export interface SyncState {
  status: SyncStatus;
  lastSyncAt: number | null;
  pendingCount: number;
  lastSeq: number;
  deviceId: string;
  errorMessage: string | null;

  setStatus: (status: SyncStatus, errorMessage?: string) => void;
  setLastSyncAt: (ts: number) => void;
  setPendingCount: (count: number) => void;
  setLastSeq: (seq: number) => void;
  hydrateFromStorage: () => void;
}

export const useSyncStore = create<SyncState>((set) => ({
  status: 'idle',
  lastSyncAt: null,
  pendingCount: 0,
  lastSeq: 0,
  deviceId: '',
  errorMessage: null,

  setStatus: (status, errorMessage) =>
    set({ status, errorMessage: errorMessage ?? null }),

  setLastSyncAt: (ts) => {
    set({ lastSyncAt: ts });
  },

  setPendingCount: (count) => set({ pendingCount: count }),

  setLastSeq: (seq) => {
    set({ lastSeq: seq });
    storageSetNumber(STORAGE_KEYS.SYNC_LAST_SEQ, seq);
  },

  hydrateFromStorage: () => {
    const lastSeq = storageGetNumber(STORAGE_KEYS.SYNC_LAST_SEQ) ?? 0;
    const deviceId = storageGet<string>(STORAGE_KEYS.SYNC_DEVICE_ID) ?? '';
    const queue = storageGet<SyncEvent[]>(STORAGE_KEYS.SYNC_QUEUE) ?? [];
    set({ lastSeq, deviceId, pendingCount: queue.length });
  },
}));
