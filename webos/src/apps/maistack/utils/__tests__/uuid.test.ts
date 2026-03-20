/**
 * Unit tests for uuid.ts
 * Tests: randomUUID with both crypto.randomUUID and fallback implementations
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { randomUUID } from '../uuid';

describe('uuid.randomUUID', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  // ============================================================================
  // Native crypto.randomUUID Tests
  // ============================================================================
  describe('when crypto.randomUUID is available', () => {
    it('should return a valid UUID v4 string format', () => {
      // Arrange & Act
      const uuid = randomUUID();

      // Assert - UUID v4 format: xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx
      expect(uuid).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    });

    it('should return a string of correct length (36 chars)', () => {
      // Arrange & Act
      const uuid = randomUUID();

      // Assert
      expect(uuid.length).toBe(36);
    });

    it('should contain exactly 4 hyphens at correct positions', () => {
      // Arrange & Act
      const uuid = randomUUID();

      // Assert
      expect(uuid.split('-').length).toBe(5);
      expect(uuid[8]).toBe('-');
      expect(uuid[13]).toBe('-');
      expect(uuid[18]).toBe('-');
      expect(uuid[23]).toBe('-');
    });

    it('should have 4 in the version position (position 14)', () => {
      // Arrange & Act
      const uuid = randomUUID();

      // Assert
      expect(uuid[14]).toBe('4');
    });

    it('should have valid variant bits in position 19', () => {
      // Arrange & Act
      const uuid = randomUUID();
      const variantChar = uuid[19].toLowerCase();

      // Assert - RFC4122 variant: [8, 9, a, b]
      expect(['8', '9', 'a', 'b']).toContain(variantChar);
    });

    it('should generate different UUIDs on successive calls', () => {
      // Arrange & Act
      const uuid1 = randomUUID();
      const uuid2 = randomUUID();
      const uuid3 = randomUUID();

      // Assert
      expect(uuid1).not.toBe(uuid2);
      expect(uuid2).not.toBe(uuid3);
      expect(uuid1).not.toBe(uuid3);
    });

    it('should generate 100 unique UUIDs', () => {
      // Arrange & Act
      const uuids = Array.from({ length: 100 }, () => randomUUID());
      const uniqueUuids = new Set(uuids);

      // Assert
      expect(uniqueUuids.size).toBe(100);
    });

    it('should use only hexadecimal characters (0-9, a-f)', () => {
      // Arrange & Act
      const uuid = randomUUID();
      const hexPattern = /^[0-9a-f-]*$/i;

      // Assert
      expect(uuid).toMatch(hexPattern);
    });

    it('should not contain uppercase letters when crypto is native', () => {
      // Arrange & Act
      const uuid = randomUUID();

      // Assert
      expect(uuid).toEqual(uuid.toLowerCase());
    });

    it('should have correct segment lengths (8-4-4-4-12)', () => {
      // Arrange & Act
      const uuid = randomUUID();
      const segments = uuid.split('-');

      // Assert
      expect(segments.length).toBe(5);
      expect(segments[0].length).toBe(8);
      expect(segments[1].length).toBe(4);
      expect(segments[2].length).toBe(4);
      expect(segments[3].length).toBe(4);
      expect(segments[4].length).toBe(12);
    });
  });

  // ============================================================================
  // Fallback Implementation Tests (without native crypto)
  // ============================================================================
  describe('fallback implementation (RFC4122 v4)', () => {
    it('should return valid UUID when crypto.randomUUID is undefined', () => {
      // Arrange
      const originalCrypto = global.crypto;
      delete (global as any).crypto;

      // Act
      const uuid = randomUUID();

      // Restore
      (global as any).crypto = originalCrypto;

      // Assert
      expect(uuid).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    });

    it('should return valid UUID when crypto.randomUUID is null', () => {
      // Arrange
      const originalCrypto = global.crypto;
      (global as any).crypto = { randomUUID: null };

      // Act
      const uuid = randomUUID();

      // Restore
      (global as any).crypto = originalCrypto;

      // Assert
      expect(uuid).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    });

    it('should return valid UUID when crypto.randomUUID is not a function', () => {
      // Arrange
      const originalCrypto = global.crypto;
      (global as any).crypto = { randomUUID: 'not-a-function' };

      // Act
      const uuid = randomUUID();

      // Restore
      (global as any).crypto = originalCrypto;

      // Assert
      expect(uuid).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    });

    it('fallback should have 4 in version position', () => {
      // Arrange
      const originalCrypto = global.crypto;
      delete (global as any).crypto;

      // Act
      const uuid = randomUUID();

      // Restore
      (global as any).crypto = originalCrypto;

      // Assert
      expect(uuid[14]).toBe('4');
    });

    it('fallback should have valid variant bits [8,9,a,b] in position 19', () => {
      // Arrange
      const originalCrypto = global.crypto;
      delete (global as any).crypto;

      // Act
      const uuid = randomUUID();

      // Restore
      (global as any).crypto = originalCrypto;

      // Assert
      const variantChar = uuid[19].toLowerCase();
      expect(['8', '9', 'a', 'b']).toContain(variantChar);
    });

    it('fallback should generate unique UUIDs', () => {
      // Arrange
      const originalCrypto = global.crypto;
      delete (global as any).crypto;

      // Act
      const uuid1 = randomUUID();
      const uuid2 = randomUUID();
      const uuid3 = randomUUID();

      // Restore
      (global as any).crypto = originalCrypto;

      // Assert
      expect(uuid1).not.toBe(uuid2);
      expect(uuid2).not.toBe(uuid3);
    });

    it('fallback should generate 50 unique UUIDs', () => {
      // Arrange
      const originalCrypto = global.crypto;
      delete (global as any).crypto;

      // Act
      const uuids = Array.from({ length: 50 }, () => randomUUID());
      const uniqueUuids = new Set(uuids);

      // Restore
      (global as any).crypto = originalCrypto;

      // Assert
      expect(uniqueUuids.size).toBe(50);
    });

    it('fallback should correct variant bits for x positions (always 8, 9, a, or b)', () => {
      // Arrange
      const originalCrypto = global.crypto;
      delete (global as any).crypto;

      // Act
      const uuid = randomUUID();

      // Restore
      (global as any).crypto = originalCrypto;

      // Assert
      const variantSegment = uuid.substring(19, 23);
      const variantChar = variantSegment[0].toLowerCase();
      expect(['8', '9', 'a', 'b']).toContain(variantChar);
    });
  });

  // ============================================================================
  // Edge Cases and Comprehensive Validation
  // ============================================================================
  describe('UUID format compliance', () => {
    it('should always produce lowercase hexadecimal output', () => {
      // Arrange & Act
      const uuid = randomUUID();

      // Assert
      expect(uuid).toEqual(uuid.toLowerCase());
    });

    it('should never have uppercase characters', () => {
      // Arrange & Act
      const uuid = randomUUID();

      // Assert
      expect(/[A-Z]/.test(uuid)).toBe(false);
    });

    it('should never have special characters except hyphens', () => {
      // Arrange & Act
      const uuid = randomUUID();

      // Assert
      expect(/[^0-9a-f-]/i.test(uuid)).toBe(false);
    });

    it('should never have leading/trailing whitespace', () => {
      // Arrange & Act
      const uuid = randomUUID();

      // Assert
      expect(uuid).toEqual(uuid.trim());
    });
  });

  // ============================================================================
  // Collision Probability Tests
  // ============================================================================
  describe('uniqueness guarantees', () => {
    it('should produce no collisions in 1000 generations', () => {
      // Arrange & Act
      const uuids = Array.from({ length: 1000 }, () => randomUUID());
      const uniqueUuids = new Set(uuids);

      // Assert
      expect(uniqueUuids.size).toBe(1000);
    });

    it('should have entropy: no duplicates in a large batch', () => {
      // Arrange & Act
      const batchSize = 500;
      const uuids = Array.from({ length: batchSize }, () => randomUUID());
      const uniqueUuids = new Set(uuids);

      // Assert - allow no collisions for 500 UUIDs
      expect(uniqueUuids.size).toBe(batchSize);
    });
  });

  // ============================================================================
  // Return Type Validation
  // ============================================================================
  describe('return type', () => {
    it('should return a string', () => {
      // Arrange & Act
      const uuid = randomUUID();

      // Assert
      expect(typeof uuid).toBe('string');
    });

    it('should return a non-empty string', () => {
      // Arrange & Act
      const uuid = randomUUID();

      // Assert
      expect(uuid.length).toBeGreaterThan(0);
    });

    it('should always return exactly 36 characters', () => {
      // Arrange & Act
      const uuids = Array.from({ length: 10 }, () => randomUUID());

      // Assert
      uuids.forEach((uuid) => {
        expect(uuid.length).toBe(36);
      });
    });
  });
});
