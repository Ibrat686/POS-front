import { MMKV } from 'react-native-mmkv';

// Single global MMKV instance (encrypted in prod via encryptionKey)
export const storage = new MMKV({
  id: 'pos-mobile-store',
  // encryptionKey: process.env.EXPO_PUBLIC_MMKV_KEY, // enable in production
});

// ─── Typed helpers ────────────────────────────────────────────────────────────

export function storageGet<T>(key: string): T | null {
  const raw = storage.getString(key);
  if (raw == null) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function storageSet<T>(key: string, value: T): void {
  storage.set(key, JSON.stringify(value));
}

export function storageDelete(key: string): void {
  storage.delete(key);
}

export function storageGetString(key: string): string | null {
  return storage.getString(key) ?? null;
}

export function storageSetString(key: string, value: string): void {
  storage.set(key, value);
}

export function storageGetNumber(key: string): number | null {
  const val = storage.getNumber(key);
  return val ?? null;
}

export function storageSetNumber(key: string, value: number): void {
  storage.set(key, value);
}

// ─── Storage keys ─────────────────────────────────────────────────────────────

export const STORAGE_KEYS = {
  // Sync
  SYNC_LAST_SEQ: 'sync:lastSeq',
  SYNC_DEVICE_ID: 'sync:deviceId',
  SYNC_QUEUE: 'sync:queue',
  SYNC_BOOTSTRAP_TS: 'sync:bootstrapTs',

  // Offline data
  OFFLINE_PRODUCTS: 'offline:products',
  OFFLINE_BRANCHES: 'offline:branches',
  OFFLINE_REGISTERS: 'offline:registers',
  OFFLINE_SETTINGS: 'offline:settings',
  OFFLINE_STOCK: 'offline:stock',

  // Session
  ACTIVE_BRANCH_ID: 'session:branchId',
  ACTIVE_REGISTER_ID: 'session:registerId',
  ACTIVE_SHIFT: 'session:shift',

  // UI prefs
  THEME: 'ui:theme',
  LAST_CATEGORY: 'ui:lastCategory',
} as const;
