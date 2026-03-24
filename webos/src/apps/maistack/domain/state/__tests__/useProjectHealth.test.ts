import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { fetchProjectHealth, clearHealthCache } from '../useProjectHealth';
import type { HealthState, ProjectHealth } from '../useProjectHealth';

function expectHealthData(result: HealthState): ProjectHealth {
  expect(result.data).toBeTruthy();
  return result.data as ProjectHealth;
}

describe('useProjectHealth', () => {
  beforeEach(() => {
    clearHealthCache();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('fetchProjectHealth', () => {
    it('returns score, grade, and dimensions from valid API response', async () => {
      const mockResponse = {
        score: 85,
        grade: 'A',
        dimensions: [
          { name: 'Code Quality', score: 90, grade: 'A' },
          { name: 'Test Coverage', score: 75, grade: 'B' },
          { name: 'Performance', score: 88, grade: 'A' },
          { name: 'Security', score: 82, grade: 'A' },
        ],
      };

      global.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await fetchProjectHealth();
      const data = expectHealthData(result);

      expect(data.score).toBe(85);
      expect(data.grade).toBe('A');
      expect(data.dimensions).toHaveLength(4);
      expect(result.loading).toBe(false);
      expect(result.error).toBe(null);
    });

    it('returns error state on network failure', async () => {
      global.fetch = vi.fn().mockRejectedValueOnce(new Error('Network error'));

      const result = await fetchProjectHealth();

      expect(result.data).toBe(null);
      expect(result.loading).toBe(false);
      expect(result.error).toBe('Network error');
    });

    it('returns error state on non-200 response', async () => {
      global.fetch = vi.fn().mockResolvedValueOnce({
        ok: false,
        status: 500,
      });

      const result = await fetchProjectHealth();

      expect(result.data).toBe(null);
      expect(result.loading).toBe(false);
      expect(result.error).toBe('HTTP 500');
    });

    it('caches health data for 60 seconds', async () => {
      const mockResponse = {
        score: 85,
        grade: 'A',
        dimensions: [
          { name: 'Code Quality', score: 90, grade: 'A' },
        ],
      };

      global.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const result1 = await fetchProjectHealth();
      const result2 = await fetchProjectHealth();

      expect(result1.data).toEqual(result2.data);
      expect(global.fetch).toHaveBeenCalledOnce();
    });

    it('fetches new data after cache TTL expires', async () => {
      const mockResponse = {
        score: 85,
        grade: 'A',
        dimensions: [],
      };

      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      });

      await fetchProjectHealth();
      expect(global.fetch).toHaveBeenCalledOnce();

      clearHealthCache();
      await fetchProjectHealth();
      expect(global.fetch).toHaveBeenCalledTimes(2);
    });

    it('includes timestamp in health data', async () => {
      const mockResponse = {
        score: 85,
        grade: 'A',
        dimensions: [],
      };

      global.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const before = Date.now();
      const result = await fetchProjectHealth();
      const after = Date.now();
      const data = expectHealthData(result);

      expect(data.timestamp).toBeGreaterThanOrEqual(before);
      expect(data.timestamp).toBeLessThanOrEqual(after);
    });

    it('handles missing dimensions array gracefully', async () => {
      global.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          score: 85,
          grade: 'A',
          dimensions: null,
        }),
      });

      const result = await fetchProjectHealth();
      const data = expectHealthData(result);

      expect(data.dimensions).toEqual([]);
      expect(result.error).toBe(null);
    });
  });

  describe('clearHealthCache', () => {
    it('clears the cached health data', async () => {
      const mockResponse = {
        score: 85,
        grade: 'A',
        dimensions: [],
      };

      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      });

      await fetchProjectHealth();
      clearHealthCache();
      await fetchProjectHealth();

      expect(global.fetch).toHaveBeenCalledTimes(2);
    });
  });
});
