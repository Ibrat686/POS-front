import { apiPost } from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';
import {
  STORAGE_KEYS,
  storageSet,
  storageSetNumber,
  storageGetNumber,
} from '@/utils/storage';
import type { SyncBootstrapData } from './types';

const BOOTSTRAP_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

/**
 * Fetches a full data snapshot from the server for a given branch.
 * Persists it to MMKV for offline use.
 * Returns the bootstrapped data.
 */
export async function bootstrapDevice(branchId: string): Promise<SyncBootstrapData> {
  const data = await apiPost<SyncBootstrapData>(ENDPOINTS.SYNC.BOOTSTRAP, { branchId });

  // Persist to MMKV
  storageSet(STORAGE_KEYS.OFFLINE_PRODUCTS, data.products);
  storageSet(STORAGE_KEYS.OFFLINE_BRANCHES, data.branches);
  storageSet(STORAGE_KEYS.OFFLINE_REGISTERS, data.registers);
  storageSet(STORAGE_KEYS.OFFLINE_SETTINGS, data.settings);
  storageSet(STORAGE_KEYS.OFFLINE_STOCK, data.stockBalances);
  storageSetNumber(STORAGE_KEYS.SYNC_BOOTSTRAP_TS, Date.now());

  return data;
}

/**
 * Returns true if the device has a valid bootstrap snapshot that is not stale.
 */
export function isBootstrapValid(): boolean {
  const ts = storageGetNumber(STORAGE_KEYS.SYNC_BOOTSTRAP_TS);
  if (!ts) return false;
  return Date.now() - ts < BOOTSTRAP_TTL_MS;
}

/**
 * Returns true if the device has any offline data at all.
 */
export function hasOfflineData(): boolean {
  const ts = storageGetNumber(STORAGE_KEYS.SYNC_BOOTSTRAP_TS);
  return ts != null && ts > 0;
}
