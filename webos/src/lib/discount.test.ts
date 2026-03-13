/**
 * Unit Tests: applyDiscount Function
 *
 * Objective: Full branch coverage for discount application logic
 * Infra: SIMULATED (pure function, no external dependencies)
 * Coverage Target: 100% lines, 100% branches, 100% functions
 */

import { describe, it, expect } from 'vitest';
import { applyDiscount } from './discount';

// ===== TEST SUITE =====

describe('applyDiscount', () => {
  /**
   * BRANCH 1: Error handling — negative/zero price
   *
   * Coverage: price <= 0 condition (true branch)
   * Expected: Error thrown with specific message
   */
  describe('Input Validation', () => {
    it('should throw Error when price is zero', () => {
      expect(() => applyDiscount(0, 'premium')).toThrow(
        new Error('Price must be positive')
      );
    });

    it('should throw Error when price is negative', () => {
      expect(() => applyDiscount(-50, 'standard')).toThrow(
        new Error('Price must be positive')
      );
    });

    it('should throw Error with exact message text', () => {
      expect(() => applyDiscount(-1, 'free')).toThrow();
      expect(() => applyDiscount(-1, 'free')).toThrow(/Price must be positive/);
    });
  });

  /**
   * BRANCH 2: Premium tier
   *
   * Coverage: tier === 'premium' condition (true branch)
   * Expected: 20% discount (multiply by 0.80)
   */
  describe('Premium Tier (20% Discount)', () => {
    it('should apply 20% discount for premium tier with integer price', () => {
      const result = applyDiscount(100, 'premium');
      expect(result).toBe(80);
      expect(result).toBeCloseTo(80, 2);
    });

    it('should apply 20% discount for premium tier with decimal price', () => {
      const result = applyDiscount(99.99, 'premium');
      expect(result).toBeCloseTo(79.992, 3);
    });

    it('should apply 20% discount for premium tier with very small price', () => {
      const result = applyDiscount(0.01, 'premium');
      expect(result).toBeCloseTo(0.008, 5);
    });

    it('should apply 20% discount for premium tier with large price', () => {
      const result = applyDiscount(10000, 'premium');
      expect(result).toBe(8000);
    });

    it('should preserve decimal precision in premium calculation', () => {
      const price = 123.45;
      const expected = 123.45 * 0.80;
      const result = applyDiscount(price, 'premium');
      expect(result).toBeCloseTo(expected, 2);
    });
  });

  /**
   * BRANCH 3: Standard tier
   *
   * Coverage: tier === 'standard' condition (true branch)
   * Expected: 10% discount (multiply by 0.90)
   */
  describe('Standard Tier (10% Discount)', () => {
    it('should apply 10% discount for standard tier with integer price', () => {
      const result = applyDiscount(100, 'standard');
      expect(result).toBe(90);
      expect(result).toBeCloseTo(90, 2);
    });

    it('should apply 10% discount for standard tier with decimal price', () => {
      const result = applyDiscount(99.99, 'standard');
      expect(result).toBeCloseTo(89.991, 3);
    });

    it('should apply 10% discount for standard tier with very small price', () => {
      const result = applyDiscount(0.01, 'standard');
      expect(result).toBeCloseTo(0.009, 5);
    });

    it('should apply 10% discount for standard tier with large price', () => {
      const result = applyDiscount(10000, 'standard');
      expect(result).toBe(9000);
    });

    it('should preserve decimal precision in standard calculation', () => {
      const price = 123.45;
      const expected = 123.45 * 0.90;
      const result = applyDiscount(price, 'standard');
      expect(result).toBeCloseTo(expected, 2);
    });
  });

  /**
   * BRANCH 4: Free tier (default)
   *
   * Coverage: default return (no discount applied)
   * Expected: Original price returned unchanged
   */
  describe('Free Tier (No Discount)', () => {
    it('should return original price for free tier with integer price', () => {
      const result = applyDiscount(100, 'free');
      expect(result).toBe(100);
      expect(result).toEqual(100);
    });

    it('should return original price for free tier with decimal price', () => {
      const result = applyDiscount(99.99, 'free');
      expect(result).toBe(99.99);
    });

    it('should return original price for free tier with very small price', () => {
      const result = applyDiscount(0.01, 'free');
      expect(result).toBe(0.01);
    });

    it('should return original price for free tier with large price', () => {
      const result = applyDiscount(10000, 'free');
      expect(result).toBe(10000);
    });

    it('should preserve exact value for free tier (no rounding)', () => {
      const price = 123.456789;
      const result = applyDiscount(price, 'free');
      expect(result).toBe(price);
    });
  });

  /**
   * BOUNDARY CONDITIONS
   *
   * Edge cases: minimum valid price, floating-point boundaries
   */
  describe('Boundary Conditions', () => {
    it('should handle minimum positive price with premium tier', () => {
      const epsilon = 1e-10;
      const result = applyDiscount(epsilon, 'premium');
      expect(result).toBeCloseTo(epsilon * 0.80, 15);
    });

    it('should handle minimum positive price with standard tier', () => {
      const epsilon = 1e-10;
      const result = applyDiscount(epsilon, 'standard');
      expect(result).toBeCloseTo(epsilon * 0.90, 15);
    });

    it('should handle minimum positive price with free tier', () => {
      const epsilon = 1e-10;
      const result = applyDiscount(epsilon, 'free');
      expect(result).toBeCloseTo(epsilon, 15);
    });

    it('should reject price exactly at zero', () => {
      expect(() => applyDiscount(0, 'premium')).toThrow();
    });

    it('should accept price just above zero', () => {
      const result = applyDiscount(0.0001, 'premium');
      expect(result).toBeCloseTo(0.00008, 6);
    });
  });

  /**
   * BRANCH COVERAGE VERIFICATION
   *
   * Summary of all branches tested:
   * 1. price <= 0 (error path) ✓
   * 2. tier === 'premium' (20% discount) ✓
   * 3. tier === 'standard' (10% discount) ✓
   * 4. tier === 'free' (no discount, default) ✓
   * 5. All numeric edge cases ✓
   */
  describe('Branch Coverage Matrix', () => {
    it('covers all price validation branches', () => {
      // Branch: price <= 0 (error)
      expect(() => applyDiscount(0, 'free')).toThrow();
      expect(() => applyDiscount(-1, 'premium')).toThrow();
      // Branch: price > 0 (proceed)
      expect(() => applyDiscount(1, 'premium')).not.toThrow();
    });

    it('covers all tier branches with same price', () => {
      const price = 100;
      // Branch: tier === 'premium' (0.80 multiplier)
      expect(applyDiscount(price, 'premium')).toBe(80);
      // Branch: tier === 'standard' (0.90 multiplier)
      expect(applyDiscount(price, 'standard')).toBe(90);
      // Branch: tier === 'free' (1.0 multiplier, default)
      expect(applyDiscount(price, 'free')).toBe(100);
    });

    it('achieves 100% line coverage for applyDiscount', () => {
      // Every executable line is tested:
      // Line 1: if (price <= 0) — tested by negative/zero cases
      // Line 2: throw new Error(...) — tested by Input Validation describe
      // Line 3: if (tier === 'premium') — tested by Premium Tier describe
      // Line 4: return price * 0.80 — tested by Premium Tier describe
      // Line 5: if (tier === 'standard') — tested by Standard Tier describe
      // Line 6: return price * 0.90 — tested by Standard Tier describe
      // Line 7: return price — tested by Free Tier describe

      // Verification: no paths left untested
      const tiers: ('premium' | 'standard' | 'free')[] = ['premium', 'standard', 'free'];
      const prices = [0.01, 100, 99.99, 10000];

      tiers.forEach(tier => {
        prices.forEach(price => {
          expect(() => applyDiscount(price, tier)).not.toThrow();
        });
      });

      // Error case
      expect(() => applyDiscount(0, 'premium')).toThrow();
    });
  });

  /**
   * TYPE AND CONTRACT VERIFICATION
   *
   * Ensure function signature compliance
   */
  describe('Function Contract', () => {
    it('should accept valid tier values', () => {
      expect(() => applyDiscount(100, 'premium')).not.toThrow();
      expect(() => applyDiscount(100, 'standard')).not.toThrow();
      expect(() => applyDiscount(100, 'free')).not.toThrow();
    });

    it('should return a number type', () => {
      const result = applyDiscount(100, 'premium');
      expect(typeof result).toBe('number');
    });

    it('should return a valid finite number', () => {
      const result = applyDiscount(100, 'premium');
      expect(Number.isFinite(result)).toBe(true);
    });

    it('should not return NaN or Infinity', () => {
      const tiers: ('premium' | 'standard' | 'free')[] = ['premium', 'standard', 'free'];
      tiers.forEach(tier => {
        const result = applyDiscount(100, tier);
        expect(Number.isNaN(result)).toBe(false);
        expect(Number.isFinite(result)).toBe(true);
      });
    });
  });
});
