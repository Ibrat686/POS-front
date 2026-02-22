import {
  generateIdempotencyKey,
  deterministicKey,
  orderIdempotencyKey,
  syncEventKey,
} from '../../src/utils/idempotency';

describe('idempotency', () => {
  describe('generateIdempotencyKey', () => {
    it('generates a valid UUID v4 string', () => {
      const key = generateIdempotencyKey();
      expect(typeof key).toBe('string');
      expect(key.length).toBe(36);
      // UUID v4 regex
      expect(key).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    });

    it('generates unique keys on each call', () => {
      const keys = new Set(Array.from({ length: 100 }, () => generateIdempotencyKey()));
      expect(keys.size).toBe(100);
    });
  });

  describe('deterministicKey', () => {
    it('produces the same key for same inputs', () => {
      expect(deterministicKey('device-1', 'order', '12345')).toBe('device-1:order:12345');
      expect(deterministicKey('device-1', 'order', '12345')).toBe('device-1:order:12345');
    });

    it('produces different keys for different inputs', () => {
      const k1 = deterministicKey('device-1', 'order');
      const k2 = deterministicKey('device-2', 'order');
      expect(k1).not.toBe(k2);
    });
  });

  describe('orderIdempotencyKey', () => {
    it('includes device ID', () => {
      const key = orderIdempotencyKey('device-abc');
      expect(key).toContain('device-abc');
    });

    it('generates unique keys for same device', () => {
      const k1 = orderIdempotencyKey('device-1');
      const k2 = orderIdempotencyKey('device-1');
      // Should be unique due to timestamp + random suffix
      expect(k1).not.toBe(k2);
    });
  });

  describe('syncEventKey', () => {
    it('includes device ID and event type', () => {
      const key = syncEventKey('device-xyz', 'order.create');
      expect(key).toContain('device-xyz');
      expect(key).toContain('order.create');
    });
  });
});
