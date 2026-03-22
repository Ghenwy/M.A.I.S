import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { relativeTime } from '../TimeUtils';

describe('TimeUtils', () => {
  describe('relativeTime', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('should return "just now" when timestamp is less than 10 seconds ago', () => {
      // Arrange
      vi.setSystemTime(new Date('2026-03-20T12:00:00Z'));
      const ts = new Date('2026-03-20T11:59:55Z').getTime(); // 5 seconds ago

      // Act
      const result = relativeTime(ts);

      // Assert
      expect(result).toBe('just now');
    });

    it('should return "just now" at boundary of 9 seconds ago', () => {
      // Arrange
      vi.setSystemTime(new Date('2026-03-20T12:00:09Z'));
      const ts = new Date('2026-03-20T12:00:00Z').getTime(); // 9 seconds ago

      // Act
      const result = relativeTime(ts);

      // Assert
      expect(result).toBe('just now');
    });

    it('should return seconds string when between 10 and 59 seconds ago', () => {
      // Arrange
      vi.setSystemTime(new Date('2026-03-20T12:00:00Z'));
      const ts = new Date('2026-03-20T11:59:30Z').getTime(); // 30 seconds ago

      // Act
      const result = relativeTime(ts);

      // Assert
      expect(result).toBe('30s ago');
    });

    it('should return seconds string at 10 second boundary', () => {
      // Arrange
      vi.setSystemTime(new Date('2026-03-20T12:00:10Z'));
      const ts = new Date('2026-03-20T12:00:00Z').getTime(); // 10 seconds ago

      // Act
      const result = relativeTime(ts);

      // Assert
      expect(result).toBe('10s ago');
    });

    it('should return seconds string at 59 second boundary', () => {
      // Arrange
      vi.setSystemTime(new Date('2026-03-20T12:00:59Z'));
      const ts = new Date('2026-03-20T12:00:00Z').getTime(); // 59 seconds ago

      // Act
      const result = relativeTime(ts);

      // Assert
      expect(result).toBe('59s ago');
    });

    it('should return minutes string when between 1 and 59 minutes ago', () => {
      // Arrange
      vi.setSystemTime(new Date('2026-03-20T12:15:00Z'));
      const ts = new Date('2026-03-20T12:00:00Z').getTime(); // 15 minutes ago

      // Act
      const result = relativeTime(ts);

      // Assert
      expect(result).toBe('15 min ago');
    });

    it('should return 1 minute at 1 minute boundary', () => {
      // Arrange
      vi.setSystemTime(new Date('2026-03-20T12:01:00Z'));
      const ts = new Date('2026-03-20T12:00:00Z').getTime(); // 1 minute ago

      // Act
      const result = relativeTime(ts);

      // Assert
      expect(result).toBe('1 min ago');
    });

    it('should return 59 minutes at 59 minute boundary', () => {
      // Arrange
      vi.setSystemTime(new Date('2026-03-20T12:59:00Z'));
      const ts = new Date('2026-03-20T12:00:00Z').getTime(); // 59 minutes ago

      // Act
      const result = relativeTime(ts);

      // Assert
      expect(result).toBe('59 min ago');
    });

    it('should return hours string when between 1 and 23 hours ago', () => {
      // Arrange
      vi.setSystemTime(new Date('2026-03-20T18:00:00Z'));
      const ts = new Date('2026-03-20T12:00:00Z').getTime(); // 6 hours ago

      // Act
      const result = relativeTime(ts);

      // Assert
      expect(result).toBe('6h ago');
    });

    it('should return 1 hour at 1 hour boundary', () => {
      // Arrange
      vi.setSystemTime(new Date('2026-03-20T13:00:00Z'));
      const ts = new Date('2026-03-20T12:00:00Z').getTime(); // 1 hour ago

      // Act
      const result = relativeTime(ts);

      // Assert
      expect(result).toBe('1h ago');
    });

    it('should return 23 hours at 23 hour boundary', () => {
      // Arrange
      vi.setSystemTime(new Date('2026-03-21T11:00:00Z'));
      const ts = new Date('2026-03-20T12:00:00Z').getTime(); // 23 hours ago

      // Act
      const result = relativeTime(ts);

      // Assert
      expect(result).toBe('23h ago');
    });

    it('should return days string when 24 or more hours ago', () => {
      // Arrange
      vi.setSystemTime(new Date('2026-03-24T12:00:00Z'));
      const ts = new Date('2026-03-20T12:00:00Z').getTime(); // 4 days ago

      // Act
      const result = relativeTime(ts);

      // Assert
      expect(result).toBe('4d ago');
    });

    it('should return 1 day at 24 hour boundary', () => {
      // Arrange
      vi.setSystemTime(new Date('2026-03-21T12:00:00Z'));
      const ts = new Date('2026-03-20T12:00:00Z').getTime(); // 1 day ago

      // Act
      const result = relativeTime(ts);

      // Assert
      expect(result).toBe('1d ago');
    });

    it('should handle very old timestamps (>30 days)', () => {
      // Arrange
      vi.setSystemTime(new Date('2026-04-20T12:00:00Z'));
      const ts = new Date('2026-03-20T12:00:00Z').getTime(); // 31 days ago

      // Act
      const result = relativeTime(ts);

      // Assert
      expect(result).toBe('31d ago');
    });

    it('should handle timestamps right at minute boundary (60 seconds)', () => {
      // Arrange
      vi.setSystemTime(new Date('2026-03-20T12:01:00Z'));
      const ts = new Date('2026-03-20T12:00:00Z').getTime(); // 60 seconds ago (1 minute)

      // Act
      const result = relativeTime(ts);

      // Assert
      expect(result).toBe('1 min ago');
    });

    it('should handle timestamps right at hour boundary (60 minutes)', () => {
      // Arrange
      vi.setSystemTime(new Date('2026-03-20T13:00:00Z'));
      const ts = new Date('2026-03-20T12:00:00Z').getTime(); // 60 minutes ago (1 hour)

      // Act
      const result = relativeTime(ts);

      // Assert
      expect(result).toBe('1h ago');
    });

    it('should handle timestamps right at day boundary (24 hours)', () => {
      // Arrange
      vi.setSystemTime(new Date('2026-03-21T12:00:00Z'));
      const ts = new Date('2026-03-20T12:00:00Z').getTime(); // 24 hours ago (1 day)

      // Act
      const result = relativeTime(ts);

      // Assert
      expect(result).toBe('1d ago');
    });

    it('should floor decimal values (not round)', () => {
      // Arrange
      vi.setSystemTime(new Date('2026-03-20T12:00:45Z'));
      const ts = new Date('2026-03-20T12:00:00Z').getTime(); // 45 seconds ago

      // Act
      const result = relativeTime(ts);

      // Assert
      expect(result).toBe('45s ago');
    });

    it('should handle edge case of 1 second ago (should still be "just now")', () => {
      // Arrange
      vi.setSystemTime(new Date('2026-03-20T12:00:01Z'));
      const ts = new Date('2026-03-20T12:00:00Z').getTime(); // 1 second ago

      // Act
      const result = relativeTime(ts);

      // Assert
      expect(result).toBe('just now');
    });

    it('should return 0 seconds representation correctly', () => {
      // Arrange
      vi.setSystemTime(new Date('2026-03-20T12:00:00Z'));
      const ts = new Date('2026-03-20T12:00:00Z').getTime(); // 0 seconds ago

      // Act
      const result = relativeTime(ts);

      // Assert
      expect(result).toBe('just now');
    });

    it('should return correct value for fractional second boundary', () => {
      // Arrange
      vi.setSystemTime(new Date('2026-03-20T12:00:00.500Z'));
      const ts = new Date('2026-03-20T11:59:55Z').getTime(); // 5.5 seconds ago

      // Act
      const result = relativeTime(ts);

      // Assert
      expect(result).toBe('just now');
    });
  });
});
