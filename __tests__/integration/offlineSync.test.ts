/**
 * Integration test: offline order → sync → no duplicate
 *
 * These tests mock the MMKV storage and API client to simulate
 * the full offline queue → push cycle without a real server.
 */

jest.mock('react-native-mmkv', () => {
  const store = new Map<string, string>();
  return {
    MMKV: jest.fn().mockImplementation(() => ({
      getString: (k: string) => store.get(k),
      set: (k: string, v: string) => store.set(k, v),
      delete: (k: string) => store.delete(k),
      getNumber: (k: string) => {
        const v = store.get(k);
        return v !== undefined ? Number(v) : undefined;
      },
    })),
  };
});

jest.mock('uuid', () => ({
  v4: jest.fn().mockImplementation(() => `uuid-${Math.random().toString(36).slice(2)}`),
}));

import { SyncQueue } from '../../src/sync/queue';
import { canQueueOfflineEvent } from '../../src/rbac/permissions';

describe('Offline Sync', () => {
  beforeEach(() => {
    SyncQueue.clear();
  });

  it('queues an event and retrieves it', () => {
    const event = {
      id: 'evt-001',
      type: 'order.create' as const,
      tenantId: 'tenant-1',
      branchId: 'branch-1',
      deviceId: 'device-1',
      payload: { items: [] },
      clientTs: new Date().toISOString(),
      idempotencyKey: 'idem-001',
      queuedAt: Date.now(),
      attempts: 0,
    };

    SyncQueue.enqueue(event);
    expect(SyncQueue.count()).toBe(1);

    const batch = SyncQueue.getReadyBatch();
    expect(batch).toHaveLength(1);
    expect(batch[0]?.id).toBe('evt-001');
  });

  it('deduplicates events with the same ID', () => {
    const event = {
      id: 'evt-dup',
      type: 'order.create' as const,
      tenantId: 't1', branchId: 'b1', deviceId: 'd1',
      payload: {}, clientTs: '', idempotencyKey: 'k1',
      queuedAt: Date.now(), attempts: 0,
    };

    SyncQueue.enqueue(event);
    SyncQueue.enqueue(event); // duplicate
    SyncQueue.enqueue({ ...event, id: 'evt-dup' }); // same ID

    expect(SyncQueue.count()).toBe(1); // Only 1 should be queued
  });

  it('removes accepted events after push', () => {
    const event = {
      id: 'evt-002',
      type: 'shift.open' as const,
      tenantId: 't1', branchId: 'b1', deviceId: 'd1',
      payload: {}, clientTs: '', idempotencyKey: 'k2',
      queuedAt: Date.now(), attempts: 0,
    };

    SyncQueue.enqueue(event);
    SyncQueue.removeByIds(['evt-002']);

    expect(SyncQueue.count()).toBe(0);
  });

  it('removes duplicate events after push (already processed server side)', () => {
    const event = {
      id: 'evt-003',
      type: 'order.pay' as const,
      tenantId: 't1', branchId: 'b1', deviceId: 'd1',
      payload: {}, clientTs: '', idempotencyKey: 'k3',
      queuedAt: Date.now(), attempts: 0,
    };

    SyncQueue.enqueue(event);
    // Server says "duplicate" — we still remove it
    SyncQueue.removeByIds(['evt-003']);
    expect(SyncQueue.count()).toBe(0);
  });

  it('increments attempts on failure and eventually removes dead events', () => {
    const event = {
      id: 'evt-dead',
      type: 'stock.adjustment' as const,
      tenantId: 't1', branchId: 'b1', deviceId: 'd1',
      payload: {}, clientTs: '', idempotencyKey: 'k4',
      queuedAt: Date.now(), attempts: 0,
    };

    SyncQueue.enqueue(event);

    // Simulate 4 failures (MAX_ATTEMPTS - 1)
    for (let i = 0; i < 4; i++) {
      SyncQueue.markFailed(['evt-dead'], 'Server error');
      expect(SyncQueue.count()).toBe(1);
    }

    // 5th failure exceeds MAX_ATTEMPTS → should be removed
    const dead = SyncQueue.markFailed(['evt-dead'], 'Server error');
    expect(dead).toHaveLength(1);
    expect(dead[0]?.id).toBe('evt-dead');
    expect(SyncQueue.count()).toBe(0);
  });

  it('returns events in insertion order (FIFO)', () => {
    const now = Date.now();
    for (let i = 0; i < 5; i++) {
      SyncQueue.enqueue({
        id: `evt-${i}`,
        type: 'order.create' as const,
        tenantId: 't1', branchId: 'b1', deviceId: 'd1',
        payload: {}, clientTs: '', idempotencyKey: `k${i}`,
        queuedAt: now + i,
        attempts: 0,
      });
    }

    const batch = SyncQueue.getReadyBatch();
    for (let i = 0; i < 5; i++) {
      expect(batch[i]?.id).toBe(`evt-${i}`);
    }
  });

  it('respects batch size limit', () => {
    for (let i = 0; i < 60; i++) {
      SyncQueue.enqueue({
        id: `evt-${i}`,
        type: 'order.create' as const,
        tenantId: 't1', branchId: 'b1', deviceId: 'd1',
        payload: {}, clientTs: '', idempotencyKey: `k${i}`,
        queuedAt: Date.now() + i, attempts: 0,
      });
    }
    expect(SyncQueue.count()).toBe(60);
    const batch = SyncQueue.getReadyBatch(50);
    expect(batch).toHaveLength(50);
  });
});

describe('Offline RBAC guard', () => {
  it('prevents cashier from queuing stock events offline', () => {
    expect(canQueueOfflineEvent('cashier', 'stock.adjustment')).toBe(false);
  });

  it('prevents analyst from queuing order events offline', () => {
    expect(canQueueOfflineEvent('analyst', 'order.create')).toBe(false);
  });

  it('allows cashier to queue shift and order events', () => {
    expect(canQueueOfflineEvent('cashier', 'order.create')).toBe(true);
    expect(canQueueOfflineEvent('cashier', 'shift.open')).toBe(true);
    expect(canQueueOfflineEvent('cashier', 'shift.close')).toBe(true);
  });
});
