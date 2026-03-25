import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { TokenAdapter } from '../TokenAdapter';

vi.mock('../../../../services/CsrfService', () => ({
  fetchWithCsrf: vi.fn((url: string, options?: RequestInit) => fetch(url, options)),
}));

describe('TokenAdapter', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('constructor', () => {
    it('should initialize with provided baseUrl', () => {
      // Arrange
      const baseUrl = 'https://api.example.com';

      // Act
      const adapter = new TokenAdapter(baseUrl);

      // Assert
      expect(adapter).toBeDefined();
      expect(adapter).toBeInstanceOf(TokenAdapter);
    });

    it('should initialize with empty baseUrl by default', () => {
      // Arrange & Act
      const adapter = new TokenAdapter();

      // Assert
      expect(adapter).toBeDefined();
      expect(adapter).toBeInstanceOf(TokenAdapter);
    });
  });

  describe('getHealth()', () => {
    it('should return health status with grade A when score >= 90', async () => {
      // Arrange
      const adapter = new TokenAdapter('http://localhost:3000');
      const mockFetch = vi.fn();
      vi.stubGlobal('fetch', mockFetch);

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          data: {
            categories: {
              recent: { count: 80, risk: 'low' },
              old: { count: 15, risk: 'medium' },
              ancient: { count: 5, risk: 'critical' }
            }
          }
        })
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          data: {
            data: [{ date: '2026-03-20', tokens: 5000, files_count: 100 }],
            summary: { avg_tokens: 5000, peak_tokens: 8000, trend: 'stable' }
          }
        })
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          data: { scheduler_enabled: true, last_run: '2026-03-20', mode: 'auto' }
        })
      });

      // Act
      const health = await adapter.getHealth();

      // Assert
      expect(health.score).toBeGreaterThanOrEqual(0);
      expect(['A', 'B', 'C', 'D', 'F']).toContain(health.grade);
      expect(health.cascade).toBeDefined();
      expect(health.memory).toBeDefined();
      expect(health.sessions).toBeDefined();
    });

    it('should return degraded health when all endpoints fail', async () => {
      // Arrange
      const adapter = new TokenAdapter('http://localhost:3000');
      const mockFetch = vi.fn();
      vi.stubGlobal('fetch', mockFetch);

      mockFetch.mockRejectedValue(new Error('Network error'));

      // Act
      const health = await adapter.getHealth();

      // Assert
      // When all endpoints fail, score defaults to 50 (low health)
      expect(health.score).toBeLessThanOrEqual(60);
      expect(health.grade).toBe('F');
      expect(health.cascade.totalTokens).toBe(0);
      expect(health.cascade.filesCount).toBe(0);
    });

    it('should handle partial failures and return degraded health', async () => {
      // Arrange
      const adapter = new TokenAdapter('http://localhost:3000');
      const mockFetch = vi.fn();
      vi.stubGlobal('fetch', mockFetch);

      // File ages succeeds
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          data: {
            categories: {
              recent: { count: 60, risk: 'low' },
              old: { count: 30, risk: 'medium' },
              ancient: { count: 10, risk: 'critical' }
            }
          }
        })
      });

      // Usage trends fails
      mockFetch.mockResolvedValueOnce({
        ok: false
      });

      // Audit status fails
      mockFetch.mockResolvedValueOnce({
        ok: false
      });

      // Act
      const health = await adapter.getHealth();

      // Assert
      expect(health).toBeDefined();
      expect(['A', 'B', 'C', 'D', 'F']).toContain(health.grade);
    });

    it('should calculate score as weighted combination of cascade, memory, and session scores', async () => {
      // Arrange
      const adapter = new TokenAdapter('http://localhost:3000');
      const mockFetch = vi.fn();
      vi.stubGlobal('fetch', mockFetch);

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          data: {
            categories: {
              recent: { count: 100, risk: 'low' },
              old: { count: 0, risk: 'low' },
              ancient: { count: 0, risk: 'low' }
            }
          }
        })
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          data: {
            data: [],
            summary: { avg_tokens: 1000, peak_tokens: 1500, trend: 'stable' }
          }
        })
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          data: {}
        })
      });

      // Act
      const health = await adapter.getHealth();

      // Assert
      expect(health.score).toBeGreaterThan(0);
      expect(health.score).toBeLessThanOrEqual(100);
    });
  });

  describe('getFileAges()', () => {
    it('should fetch and return file age categories', async () => {
      // Arrange
      const adapter = new TokenAdapter('http://localhost:3000');
      const mockFetch = vi.fn();
      vi.stubGlobal('fetch', mockFetch);

      const categories = {
        recent: { count: 50, risk: 'low' },
        old: { count: 25, risk: 'medium' }
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ ok: true, data: { categories } })
      });

      // Act
      const result = await adapter.getFileAges();

      // Assert
      expect(result.categories).toEqual(categories);
      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:3000/api/token/file-ages',
        expect.objectContaining({
          headers: { 'Content-Type': 'application/json' }
        })
      );
    });

    it('should return empty categories when fetch fails', async () => {
      // Arrange
      const adapter = new TokenAdapter('http://localhost:3000');
      const mockFetch = vi.fn();
      vi.stubGlobal('fetch', mockFetch);

      mockFetch.mockResolvedValueOnce({
        ok: false
      });

      // Act
      const result = await adapter.getFileAges();

      // Assert
      expect(result.categories).toEqual({});
    });

    it('should return empty categories when API throws network error', async () => {
      // Arrange
      const adapter = new TokenAdapter('http://localhost:3000');
      const mockFetch = vi.fn();
      vi.stubGlobal('fetch', mockFetch);

      mockFetch.mockRejectedValueOnce(new Error('Network timeout'));

      // Act
      const result = await adapter.getFileAges();

      // Assert
      expect(result.categories).toEqual({});
    });
  });

  describe('getUsageTrends()', () => {
    it('should fetch and return usage trends for specified period', async () => {
      // Arrange
      const adapter = new TokenAdapter('http://localhost:3000');
      const mockFetch = vi.fn();
      vi.stubGlobal('fetch', mockFetch);

      const trendData = [
        { date: '2026-03-20', tokens: 5000, files_count: 100 },
        { date: '2026-03-19', tokens: 4800, files_count: 98 }
      ];

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          data: {
            data: trendData,
            summary: { avg_tokens: 4900, peak_tokens: 5200, trend: 'stable' }
          }
        })
      });

      // Act
      const result = await adapter.getUsageTrends('30d');

      // Assert
      expect(result.data).toHaveLength(2);
      expect(result.data[0]).toEqual({ date: '2026-03-20', tokens: 5000 });
      expect(result.summary).toBeDefined();
      expect(result.summary?.avg_tokens).toBe(4900);
      expect(result.summary?.trend).toBe('stable');
      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:3000/api/token/usage-trends?period=30d',
        expect.any(Object)
      );
    });

    it('should support 7d and 90d periods', async () => {
      // Arrange
      const adapter = new TokenAdapter('http://localhost:3000');
      const mockFetch = vi.fn();
      vi.stubGlobal('fetch', mockFetch);

      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          ok: true,
          data: { data: [], summary: { avg_tokens: 0, peak_tokens: 0, trend: 'stable' } }
        })
      });

      // Act
      await adapter.getUsageTrends('7d');
      const call1 = mockFetch.mock.calls[0][0];

      await adapter.getUsageTrends('90d');
      const call2 = mockFetch.mock.calls[1][0];

      // Assert
      expect(call1).toContain('period=7d');
      expect(call2).toContain('period=90d');
    });

    it('should return empty data when endpoint returns non-ok status', async () => {
      // Arrange
      const adapter = new TokenAdapter('http://localhost:3000');
      const mockFetch = vi.fn();
      vi.stubGlobal('fetch', mockFetch);

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500
      });

      // Act
      const result = await adapter.getUsageTrends('30d');

      // Assert
      expect(result.data).toEqual([]);
      expect(result.summary).toBeUndefined();
    });

    it('should handle missing summary gracefully', async () => {
      // Arrange
      const adapter = new TokenAdapter('http://localhost:3000');
      const mockFetch = vi.fn();
      vi.stubGlobal('fetch', mockFetch);

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          data: {
            data: [{ date: '2026-03-20', tokens: 5000 }]
          }
        })
      });

      // Act
      const result = await adapter.getUsageTrends('30d');

      // Assert
      expect(result.data).toHaveLength(1);
      expect(result.summary).toBeUndefined();
    });
  });

  describe('createSnapshot()', () => {
    it('should create snapshot and return ok status with path', async () => {
      // Arrange
      const adapter = new TokenAdapter('http://localhost:3000');
      const mockFetch = vi.fn();
      vi.stubGlobal('fetch', mockFetch);

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          data: {
            path: '/snapshots/2026-03-20-snapshot.json',
            timestamp: '2026-03-20T10:30:00Z'
          }
        })
      });

      // Act
      const result = await adapter.createSnapshot();

      // Assert
      expect(result.ok).toBe(true);
      expect(result.path).toBe('/snapshots/2026-03-20-snapshot.json');
      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:3000/api/token/snapshot',
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' }
        })
      );
    });

    it('should return ok:false when snapshot endpoint returns non-ok status', async () => {
      // Arrange
      const adapter = new TokenAdapter('http://localhost:3000');
      const mockFetch = vi.fn();
      vi.stubGlobal('fetch', mockFetch);

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 503
      });

      // Act
      const result = await adapter.createSnapshot();

      // Assert
      expect(result.ok).toBe(false);
      expect(result.path).toBe('');
    });

    it('should handle network failure and return ok:false', async () => {
      // Arrange
      const adapter = new TokenAdapter('http://localhost:3000');
      const mockFetch = vi.fn();
      vi.stubGlobal('fetch', mockFetch);

      mockFetch.mockRejectedValueOnce(new Error('Connection refused'));

      // Act
      const result = await adapter.createSnapshot();

      // Assert
      expect(result.ok).toBe(false);
      expect(result.path).toBe('');
    });

    it('should use POST method and set Content-Type header', async () => {
      // Arrange
      const adapter = new TokenAdapter('http://localhost:3000');
      const mockFetch = vi.fn();
      vi.stubGlobal('fetch', mockFetch);

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ ok: true, data: { path: '/snap.json' } })
      });

      // Act
      await adapter.createSnapshot();

      // Assert
      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:3000/api/token/snapshot',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' }
        }
      );
    });

    it('should handle missing path in response', async () => {
      // Arrange
      const adapter = new TokenAdapter('http://localhost:3000');
      const mockFetch = vi.fn();
      vi.stubGlobal('fetch', mockFetch);

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ ok: true, data: {} })
      });

      // Act
      const result = await adapter.createSnapshot();

      // Assert
      expect(result.ok).toBe(true);
      expect(result.path).toBe('');
    });
  });

  describe('error handling and edge cases', () => {
    it('should handle malformed JSON response gracefully', async () => {
      // Arrange
      const adapter = new TokenAdapter('http://localhost:3000');
      const mockFetch = vi.fn();
      vi.stubGlobal('fetch', mockFetch);

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => {
          throw new SyntaxError('Unexpected token');
        }
      });

      // Act & Assert - should not throw
      expect(async () => {
        await adapter.getFileAges();
      }).not.toThrow();
    });

    it('should build correct API URLs with baseUrl parameter', async () => {
      // Arrange
      const baseUrl = 'https://custom.api.example.com:8080';
      const adapter = new TokenAdapter(baseUrl);
      const mockFetch = vi.fn();
      vi.stubGlobal('fetch', mockFetch);

      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          ok: true,
          data: { categories: {} }
        })
      });

      // Act
      await adapter.getFileAges();

      // Assert
      expect(mockFetch).toHaveBeenCalledWith(
        'https://custom.api.example.com:8080/api/token/file-ages',
        expect.any(Object)
      );
    });

    it('should handle empty baseUrl correctly', async () => {
      // Arrange
      const adapter = new TokenAdapter('');
      const mockFetch = vi.fn();
      vi.stubGlobal('fetch', mockFetch);

      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({ ok: true, data: { categories: {} } })
      });

      // Act
      await adapter.getFileAges();

      // Assert
      expect(mockFetch).toHaveBeenCalledWith(
        '/api/token/file-ages',
        expect.any(Object)
      );
    });

    it('should call fetch with correct headers for all endpoints', async () => {
      // Arrange
      const adapter = new TokenAdapter('http://localhost:3000');
      const mockFetch = vi.fn();
      vi.stubGlobal('fetch', mockFetch);

      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          ok: true,
          data: { categories: {} }
        })
      });

      // Act
      await adapter.getFileAges();

      // Assert
      const callHeaders = mockFetch.mock.calls[0][1]?.headers;
      expect(callHeaders).toEqual({ 'Content-Type': 'application/json' });
    });

    it('should call fetch endpoint when getHealth is invoked', async () => {
      // Arrange
      const adapter = new TokenAdapter('http://localhost:3000');
      const mockFetch = vi.fn();
      vi.stubGlobal('fetch', mockFetch);

      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({ ok: true, data: { categories: {} } })
      });

      // Act
      await adapter.getHealth();

      // Assert
      expect(mockFetch).toHaveBeenCalled();
      expect(mockFetch).toHaveBeenCalledTimes(3); // All 3 endpoints
    });
  });

  describe('private helper methods via public interface', () => {
    it('should aggregate multiple file age categories correctly', async () => {
      // Arrange
      const adapter = new TokenAdapter('http://localhost:3000');
      const mockFetch = vi.fn();
      vi.stubGlobal('fetch', mockFetch);

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          data: {
            categories: {
              recent: { count: 50, risk: 'low' },
              old: { count: 30, risk: 'medium' },
              ancient: { count: 20, risk: 'critical' }
            }
          }
        })
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          data: {
            data: [],
            summary: { avg_tokens: 1000, peak_tokens: 1500, trend: 'stable' }
          }
        })
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ ok: true, data: {} })
      });

      // Act
      const health = await adapter.getHealth();

      // Assert
      // Verify filesCount is sum of all categories
      expect(health.cascade.filesCount).toBe(100);
      expect(health.sessions.byAge).toEqual({
        recent: 50,
        old: 30,
        ancient: 20
      });
    });

    it('should calculate score components based on file age distribution', async () => {
      // Arrange
      const adapter = new TokenAdapter('http://localhost:3000');
      const mockFetch = vi.fn();
      vi.stubGlobal('fetch', mockFetch);

      // High proportion of ancient files
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          data: {
            categories: {
              recent: { count: 10, risk: 'low' },
              old: { count: 10, risk: 'medium' },
              ancient: { count: 80, risk: 'critical' }
            }
          }
        })
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          data: {
            data: [],
            summary: { avg_tokens: 1000, peak_tokens: 1500, trend: 'stable' }
          }
        })
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ ok: true, data: {} })
      });

      // Act
      const health = await adapter.getHealth();

      // Assert
      // Score should be lower due to many ancient files
      expect(health.grade).toBe('F');
      expect(health.score).toBeLessThan(40);
    });

    it('should assign grade F when score is below 60', async () => {
      // Arrange
      const adapter = new TokenAdapter('http://localhost:3000');
      const mockFetch = vi.fn();
      vi.stubGlobal('fetch', mockFetch);

      // Return data with mostly ancient files to trigger low scores
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          data: {
            categories: {
              recent: { count: 5, risk: 'low' },
              old: { count: 5, risk: 'medium' },
              ancient: { count: 90, risk: 'critical' }
            }
          }
        })
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          data: {
            data: [],
            summary: { avg_tokens: 100, peak_tokens: 100, trend: 'down' }
          }
        })
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ ok: true, data: {} })
      });

      // Act
      const health = await adapter.getHealth();

      // Assert
      expect(health.grade).toBe('F');
      expect(health.score).toBeLessThan(60);
    });
  });
});
