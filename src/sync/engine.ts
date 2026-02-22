/**
 * Offline Sync Engine
 *
 * Responsibilities:
 *  1. Bootstrap — fetch full snapshot on first run or stale data
 *  2. Push — send queued offline events to server, handle accepted/duplicate/error
 *  3. Pull — fetch new server events and apply them to local state
 *
 * Rules:
 *  - Server is authoritative
 *  - No duplicate orders (deduplication by idempotencyKey)
 *  - Price overrides are flagged (not silently accepted)
 *  - Events that fail MAX_ATTEMPTS are moved to dead-letter log
 */

import { v4 as uuidv4 } from 'uuid';
import NetInfo from '@react-native-community/netinfo';
import { apiPost, apiGet } from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';
import { SyncQueue } from './queue';
import { bootstrapDevice, isBootstrapValid } from './bootstrap';
import { useSyncStore } from '@/store/syncStore';
import {
  STORAGE_KEYS,
  storageGet,
  storageSet,
  storageGetString,
  storageSetString,
} from '@/utils/storage';
import { canQueueOfflineEvent } from '@/rbac/permissions';
import { getAuthStore } from '@/store/authStore';
import type { QueuedEvent, SyncPushResponse, SyncPullResponse } from './types';
import type { SyncEvent, SyncBootstrapData } from '@/types/domain';

const BATCH_SIZE = Number(process.env.EXPO_PUBLIC_SYNC_BATCH_SIZE ?? 50);

// ─── Device ID ────────────────────────────────────────────────────────────────

function getOrCreateDeviceId(): string {
  let id = storageGetString(STORAGE_KEYS.SYNC_DEVICE_ID);
  if (!id) {
    id = uuidv4();
    storageSetString(STORAGE_KEYS.SYNC_DEVICE_ID, id);
  }
  return id;
}

// ─── Public API ───────────────────────────────────────────────────────────────

export const SyncEngine = {
  /**
   * Enqueues an offline event for later sync.
   * Validates RBAC before queuing to prevent unauthorized offline events.
   */
  enqueueEvent(
    type: SyncEvent['type'],
    payload: Record<string, unknown>,
    idempotencyKey: string,
    branchId: string,
  ): void {
    const { role, tenantId, userId } = getAuthStore();
    if (!role || !tenantId || !userId) {
      throw new Error('Not authenticated');
    }

    // Offline RBAC guard
    if (!canQueueOfflineEvent(role, type)) {
      throw new Error(`Role ${role} is not permitted to queue ${type} events`);
    }

    const event: QueuedEvent = {
      id: uuidv4(),
      type,
      tenantId,
      branchId,
      deviceId: getOrCreateDeviceId(),
      payload,
      clientTs: new Date().toISOString(),
      idempotencyKey,
      queuedAt: Date.now(),
      attempts: 0,
    };

    SyncQueue.enqueue(event);
    useSyncStore.getState().setPendingCount(SyncQueue.count());
  },

  /**
   * Bootstrap: fetch full snapshot for a branch.
   * Skips if valid bootstrap exists unless forced.
   */
  async bootstrap(branchId: string, force = false): Promise<SyncBootstrapData | null> {
    if (!force && isBootstrapValid()) return null;

    const net = await NetInfo.fetch();
    if (!net.isConnected) return null;

    useSyncStore.getState().setStatus('syncing');
    try {
      const data = await bootstrapDevice(branchId);
      useSyncStore.getState().setStatus('idle');
      return data;
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Bootstrap failed';
      useSyncStore.getState().setStatus('error', msg);
      return null;
    }
  },

  /**
   * Push: send pending events to server.
   * Handles accepted / duplicate / error per-event.
   */
  async push(): Promise<{ accepted: number; duplicate: number; failed: number }> {
    const net = await NetInfo.fetch();
    if (!net.isConnected) {
      useSyncStore.getState().setStatus('offline');
      return { accepted: 0, duplicate: 0, failed: 0 };
    }

    const batch = SyncQueue.getReadyBatch(BATCH_SIZE);
    if (batch.length === 0) return { accepted: 0, duplicate: 0, failed: 0 };

    useSyncStore.getState().setStatus('syncing');

    try {
      const response = await apiPost<SyncPushResponse>(ENDPOINTS.SYNC.PUSH, {
        events: batch.map(e => ({
          id: e.id,
          type: e.type,
          tenantId: e.tenantId,
          branchId: e.branchId,
          deviceId: e.deviceId,
          payload: e.payload,
          clientTs: e.clientTs,
          idempotencyKey: e.idempotencyKey,
        })),
      });

      let accepted = 0;
      let duplicate = 0;
      let failed = 0;
      const toRemove: string[] = [];
      const toFail: string[] = [];

      for (const result of response.results) {
        if (result.status === 'accepted') {
          accepted++;
          toRemove.push(result.id);
        } else if (result.status === 'duplicate') {
          duplicate++;
          toRemove.push(result.id); // remove duplicates too — they're already processed
        } else {
          failed++;
          toFail.push(result.id);
        }
      }

      SyncQueue.removeByIds(toRemove);
      if (toFail.length > 0) {
        SyncQueue.markFailed(toFail, 'Server rejected event');
      }

      useSyncStore.getState().setPendingCount(SyncQueue.count());
      useSyncStore.getState().setLastSyncAt(Date.now());
      useSyncStore.getState().setStatus('idle');

      return { accepted, duplicate, failed };
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Push failed';
      useSyncStore.getState().setStatus('error', msg);
      // Mark all batch events as failed for retry
      SyncQueue.markFailed(batch.map(e => e.id), msg);
      useSyncStore.getState().setPendingCount(SyncQueue.count());
      return { accepted: 0, duplicate: 0, failed: batch.length };
    }
  },

  /**
   * Pull: fetch new server events since lastSeq.
   * Applies product/stock updates to local MMKV snapshot.
   */
  async pull(branchId: string): Promise<number> {
    const net = await NetInfo.fetch();
    if (!net.isConnected) return 0;

    const { lastSeq, deviceId } = useSyncStore.getState();
    const resolvedDeviceId = deviceId || getOrCreateDeviceId();

    useSyncStore.getState().setStatus('syncing');

    try {
      const response = await apiGet<SyncPullResponse>(ENDPOINTS.SYNC.PULL, {
        branchId,
        deviceId: resolvedDeviceId,
        lastSeq,
      });

      if (response.events.length > 0) {
        applyPulledEvents(response.events);
        useSyncStore.getState().setLastSeq(response.lastSeq);
      }

      useSyncStore.getState().setLastSyncAt(Date.now());
      useSyncStore.getState().setStatus('idle');

      return response.events.length;
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Pull failed';
      useSyncStore.getState().setStatus('error', msg);
      return 0;
    }
  },

  /**
   * Full sync cycle: push pending events, then pull new events.
   */
  async sync(branchId: string) {
    const pushResult = await this.push();
    const pulledCount = await this.pull(branchId);
    return { ...pushResult, pulled: pulledCount };
  },

  getDeviceId: getOrCreateDeviceId,
  getPendingCount: () => SyncQueue.count(),
};

// ─── Apply pulled events to local MMKV snapshot ───────────────────────────────

type PulledEvent = SyncPullResponse['events'][number];

function applyPulledEvents(events: PulledEvent[]) {
  for (const event of events) {
    try {
      applyEvent(event);
    } catch (e) {
      // Log and continue — don't block on a single bad event
      console.warn('[SyncEngine] Failed to apply event', event.id, e);
    }
  }
}

function applyEvent(event: PulledEvent) {
  switch (event.type) {
    case 'stock.adjustment': {
      const { productId, branchId, qty } = event.payload as {
        productId: string;
        branchId: string;
        qty: number;
      };
      applyStockDelta(branchId, productId, qty);
      break;
    }
    case 'order.create':
    case 'order.pay': {
      // Deduct stock for each item
      const items = event.payload['items'] as Array<{
        productId: string;
        qty: number;
      }> | undefined;
      const branchId = event.payload['branchId'] as string | undefined;
      if (items && branchId) {
        for (const item of items) {
          applyStockDelta(branchId, item.productId, -item.qty);
        }
      }
      break;
    }
    default:
      // Other event types don't need local snapshot updates
      break;
  }
}

function applyStockDelta(branchId: string, productId: string, delta: number) {
  const stockList = storageGet<Array<{ branchId: string; productId: string; qty: number; reservedQty: number; updatedAt: string }>>(
    STORAGE_KEYS.OFFLINE_STOCK,
  ) ?? [];

  const idx = stockList.findIndex(
    s => s.branchId === branchId && s.productId === productId,
  );

  if (idx >= 0) {
    const current = stockList[idx];
    if (current) {
      stockList[idx] = {
        ...current,
        qty: current.qty + delta,
        updatedAt: new Date().toISOString(),
      };
    }
  }
  // If not found, we don't create a new entry — wait for next bootstrap

  storageSet(STORAGE_KEYS.OFFLINE_STOCK, stockList);
}
