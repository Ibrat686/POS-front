import { v4 as uuidv4 } from 'uuid';

/**
 * Generates a cryptographically random UUID v4 idempotency key.
 * Used for POST /orders, POST /sync/push, AI jobs, etc.
 */
export function generateIdempotencyKey(): string {
  return uuidv4();
}

/**
 * Generates a deterministic idempotency key for a given set of stable parameters.
 * Useful for offline queue deduplication.
 */
export function deterministicKey(...parts: (string | number)[]): string {
  return parts.join(':');
}

/**
 * Generates a device-scoped order key.
 * Format: device:<deviceId>:order:<timestamp>:<random>
 */
export function orderIdempotencyKey(deviceId: string): string {
  return `device:${deviceId}:order:${Date.now()}:${uuidv4().slice(0, 8)}`;
}

/**
 * Generates a device-scoped sync event key.
 */
export function syncEventKey(deviceId: string, eventType: string): string {
  return `device:${deviceId}:${eventType}:${Date.now()}:${uuidv4().slice(0, 8)}`;
}
