import { describe, it, expect } from 'vitest';
import {
  isStaleDomain,
  isStaleDomainWithThreshold,
  getEffectiveStalenessHours,
  DEFAULT_STALENESS_HOURS,
} from '@domain/rules/staleness-rules.js';

describe('staleness-rules', () => {
  describe('isStaleDomain', () => {
    it('should return true when last_verified > DEFAULT_STALENESS_HOURS ago', () => {
      const oldDate = new Date(Date.now() - (DEFAULT_STALENESS_HOURS + 1) * 60 * 60 * 1000);
      const result = isStaleDomain(oldDate.toISOString(), new Date());
      expect(result).toBe(true);
    });

    it('should return false when last_verified is recent', () => {
      const recentDate = new Date(Date.now() - 1 * 60 * 60 * 1000); // 1 hour ago
      const result = isStaleDomain(recentDate.toISOString(), new Date());
      expect(result).toBe(false);
    });
  });

  describe('isStaleDomainWithThreshold', () => {
    it('should respect custom threshold', () => {
      const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
      const result = isStaleDomainWithThreshold(twoHoursAgo.toISOString(), new Date(), 1);
      expect(result).toBe(true);
    });

    it('should return false when within custom threshold', () => {
      const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
      const result = isStaleDomainWithThreshold(twoHoursAgo.toISOString(), new Date(), 3);
      expect(result).toBe(false);
    });
  });

  describe('getEffectiveStalenessHours', () => {
    it('should return domain value when provided', () => {
      expect(getEffectiveStalenessHours(24)).toBe(24);
    });

    it('should return default when domain value is undefined', () => {
      expect(getEffectiveStalenessHours(undefined)).toBe(DEFAULT_STALENESS_HOURS);
    });

    it('should use provided default when domain value is undefined', () => {
      expect(getEffectiveStalenessHours(undefined, 48)).toBe(48);
    });
  });
});
