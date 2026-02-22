import { STORAGE_KEYS, storageGet, storageSet } from '@/utils/storage';
import type { QueuedEvent } from './types';

const MAX_ATTEMPTS = 5;

/**
 * Persistent event queue backed by MMKV.
 * All mutations are atomic within a single read-modify-write cycle.
 */
export const SyncQueue = {
  getAll(): QueuedEvent[] {
    return storageGet<QueuedEvent[]>(STORAGE_KEYS.SYNC_QUEUE) ?? [];
  },

  /**
   * Enqueue a new event. Deduplicates by event.id.
   */
  enqueue(event: QueuedEvent): void {
    const queue = this.getAll();
    if (queue.some(e => e.id === event.id)) return; // already queued
    storageSet(STORAGE_KEYS.SYNC_QUEUE, [...queue, event]);
  },

  /**
   * Remove events by IDs (after successful push).
   */
  removeByIds(ids: string[]): void {
    const set = new Set(ids);
    const queue = this.getAll().filter(e => !set.has(e.id));
    storageSet(STORAGE_KEYS.SYNC_QUEUE, queue);
  },

  /**
   * Mark events as failed and increment attempt count.
   * Events exceeding MAX_ATTEMPTS are removed from queue with error logged.
   */
  markFailed(ids: string[], error: string): QueuedEvent[] {
    const queue = this.getAll();
    const dead: QueuedEvent[] = [];
    const updated: QueuedEvent[] = [];

    for (const e of queue) {
      if (!ids.includes(e.id)) {
        updated.push(e);
        continue;
      }
      const next = { ...e, attempts: e.attempts + 1, lastError: error };
      if (next.attempts >= MAX_ATTEMPTS) {
        dead.push(next);
      } else {
        updated.push(next);
      }
    }

    storageSet(STORAGE_KEYS.SYNC_QUEUE, updated);
    return dead;
  },

  /**
   * Get events ready to push (sorted by queuedAt, limit batch size).
   */
  getReadyBatch(batchSize = 50): QueuedEvent[] {
    return this.getAll()
      .sort((a, b) => a.queuedAt - b.queuedAt)
      .slice(0, batchSize);
  },

  count(): number {
    return this.getAll().length;
  },

  clear(): void {
    storageSet(STORAGE_KEYS.SYNC_QUEUE, []);
  },
};
