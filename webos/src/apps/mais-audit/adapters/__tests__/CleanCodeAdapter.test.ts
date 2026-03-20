// @vitest-environment jsdom
// Unit tests for CleanCodeAdapter HTTP adapter
// BDD/AAA pattern: Arrange/Act/Assert
// Mocks fetch to test API integration

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { CleanCodeAdapter } from '../CleanCodeAdapter';
import type {
  CleanCodeHealthResponse,
  ViolationsResponse,
  CleanCodeProfilesResponse,
  CleanCodeTrendResponse
} from '../../domain/types';

// Mock fetch globally
vi.stubGlobal('fetch', vi.fn());

describe('CleanCodeAdapter', () => {
  let adapter: CleanCodeAdapter;
  let mockFetch: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    mockFetch = vi.mocked(global.fetch);
    adapter = new CleanCodeAdapter('http://localhost:5173');
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('constructor', () => {
    it('should initialize with provided baseUrl', () => {
      // Arrange
      const baseUrl = 'http://example.com';

      // Act
      const instance = new CleanCodeAdapter(baseUrl);

      // Assert
      expect(instance).toBeDefined();
    });

    it('should accept empty baseUrl', () => {
      // Arrange & Act
      const instance = new CleanCodeAdapter('');

      // Assert
      expect(instance).toBeDefined();
    });

    it('should default to empty baseUrl when not provided', () => {
      // Arrange & Act
      const instance = new CleanCodeAdapter();

      // Assert
      expect(instance).toBeDefined();
    });
  });

  describe('getHealth', () => {
    it('should fetch and return health data on success', async () => {
      // Arrange
      const mockResponse: CleanCodeHealthResponse = {
        ok: true,
        data: {
          score: 82,
          grade: 'B',
          dimensions: {
            profileCoverage: 0.9,
            enrichmentLevel: 0.85,
            violationRate: 0.15,
            agentCompliance: 0.92
          },
          profileCount: 5,
          enrichedCount: 4,
          violationsCount: 12,
          generated: '2026-03-20T10:00:00Z'
        }
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => mockResponse
      });

      // Act
      const result = await adapter.getHealth();

      // Assert
      expect(result).toEqual(mockResponse.data);
      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:5173/api/cleancode/health',
        expect.objectContaining({
          headers: { 'Content-Type': 'application/json' }
        })
      );
    });

    it('should return default health when API returns non-ok status', async () => {
      // Arrange
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => ({})
      });

      // Act
      const result = await adapter.getHealth();

      // Assert
      expect(result.score).toBe(1);
      expect(result.grade).toBe('?');
      expect(result.profileCount).toBe(0);
    });

    it('should return default health when response data is invalid', async () => {
      // Arrange
      const invalidResponse: Partial<CleanCodeHealthResponse> = {
        ok: true,
        data: undefined // Missing data
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => invalidResponse
      });

      // Act
      const result = await adapter.getHealth();

      // Assert
      expect(result.score).toBe(1);
      expect(result.grade).toBe('?');
    });

    it('should return default health on network error', async () => {
      // Arrange
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      // Act
      const result = await adapter.getHealth();

      // Assert
      expect(result.score).toBe(1);
      expect(result.grade).toBe('?');
      expect(result.dimensions.profileCoverage).toBe(1);
    });

    it('should handle fetch rejection gracefully', async () => {
      // Arrange
      const error = new Error('Connection timeout');
      mockFetch.mockRejectedValueOnce(error);

      // Act
      const result = await adapter.getHealth();

      // Assert
      expect(result).toBeDefined();
      expect(result.score).toBe(1);
    });
  });

  describe('getViolations', () => {
    it('should fetch violations without filters', async () => {
      // Arrange
      const mockResponse: ViolationsResponse = {
        ok: true,
        data: {
          violations: [
            {
              id: 'v1',
              type: 'function-size',
              severity: 'high',
              file: 'src/main.ts',
              line: 10,
              column: 0,
              message: 'Function too large (180 LOC)',
              category: 'complexity',
              source: 'cleancode-check',
              recommendation: 'Refactor function into smaller units'
            }
          ],
          summary: { total: 1 }
        }
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => mockResponse
      });

      // Act
      const result = await adapter.getViolations();

      // Assert
      expect(result.violations).toHaveLength(1);
      expect(result.violations[0].id).toBe('v1');
      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:5173/api/cleancode/violations',
        expect.any(Object)
      );
    });

    it('should fetch violations with severity filter', async () => {
      // Arrange
      const mockResponse: ViolationsResponse = {
        ok: true,
        data: {
          violations: [
            {
              id: 'v1',
              type: 'function-size',
              severity: 'critical',
              file: 'src/main.ts',
              line: 10,
              column: 0,
              message: 'Function too large',
              category: 'complexity',
              source: 'cleancode-check',
              recommendation: 'Refactor'
            }
          ],
          summary: { total: 1 }
        }
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => mockResponse
      });

      // Act
      const result = await adapter.getViolations({ severity: 'critical' });

      // Assert
      expect(result.violations).toHaveLength(1);
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('severity=critical'),
        expect.any(Object)
      );
    });

    it('should fetch violations with pagination', async () => {
      // Arrange
      const mockResponse: ViolationsResponse = {
        ok: true,
        data: {
          violations: [],
          summary: { total: 100 }
        }
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => mockResponse
      });

      // Act
      const result = await adapter.getViolations({ page: 2, pageSize: 10 });

      // Assert
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('page=2'),
        expect.any(Object)
      );
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('pageSize=10'),
        expect.any(Object)
      );
    });

    it('should return empty violations on API error', async () => {
      // Arrange
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404
      });

      // Act
      const result = await adapter.getViolations();

      // Assert
      expect(result.violations).toEqual([]);
      expect(result.summary.total).toBe(0);
    });

    it('should return empty violations on invalid response', async () => {
      // Arrange
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ ok: true, data: undefined })
      });

      // Act
      const result = await adapter.getViolations();

      // Assert
      expect(result.violations).toEqual([]);
      expect(result.summary.total).toBe(0);
    });

    it('should return empty violations on network error', async () => {
      // Arrange
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      // Act
      const result = await adapter.getViolations();

      // Assert
      expect(result.violations).toEqual([]);
      expect(result.summary.total).toBe(0);
    });

    it('should build correct URL with multiple filters', async () => {
      // Arrange
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ ok: true, data: { violations: [], summary: { total: 0 } } })
      });

      // Act
      await adapter.getViolations({
        severity: 'high',
        profile: 'typescript',
        page: 1,
        pageSize: 20
      });

      // Assert
      const callUrl = mockFetch.mock.calls[0][0];
      expect(callUrl).toContain('severity=high');
      expect(callUrl).toContain('profile=typescript');
      expect(callUrl).toContain('page=1');
      expect(callUrl).toContain('pageSize=20');
    });
  });

  describe('getProfiles', () => {
    it('should fetch and return profiles', async () => {
      // Arrange
      const mockResponse: CleanCodeProfilesResponse = {
        ok: true,
        data: [
          { name: 'typescript', description: 'TypeScript profile' },
          { name: 'javascript', description: 'JavaScript profile' }
        ]
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => mockResponse
      });

      // Act
      const result = await adapter.getProfiles();

      // Assert
      expect(result).toHaveLength(2);
      expect(result[0].name).toBe('typescript');
    });

    it('should return empty array on API error', async () => {
      // Arrange
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500
      });

      // Act
      const result = await adapter.getProfiles();

      // Assert
      expect(result).toEqual([]);
    });

    it('should return empty array on invalid response', async () => {
      // Arrange
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ ok: true, data: undefined })
      });

      // Act
      const result = await adapter.getProfiles();

      // Assert
      expect(result).toEqual([]);
    });

    it('should return empty array on network error', async () => {
      // Arrange
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      // Act
      const result = await adapter.getProfiles();

      // Assert
      expect(result).toEqual([]);
    });

    it('should call correct endpoint', async () => {
      // Arrange
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ ok: true, data: [] })
      });

      // Act
      await adapter.getProfiles();

      // Assert
      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:5173/api/cleancode/profiles',
        expect.objectContaining({
          headers: { 'Content-Type': 'application/json' }
        })
      );
    });
  });

  describe('getTrend', () => {
    it('should fetch trend data for 7 days', async () => {
      // Arrange
      const mockResponse: CleanCodeTrendResponse = {
        ok: true,
        data: {
          available: true,
          period: '7d',
          trend: [
            { date: '2026-03-13', score: 75 },
            { date: '2026-03-20', score: 82 }
          ]
        }
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => mockResponse
      });

      // Act
      const result = await adapter.getTrend('7d');

      // Assert
      expect(result.available).toBe(true);
      expect(result.trend).toHaveLength(2);
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('period=7d'),
        expect.any(Object)
      );
    });

    it('should fetch trend data for 30 days', async () => {
      // Arrange
      const mockResponse: CleanCodeTrendResponse = {
        ok: true,
        data: {
          available: true,
          period: '30d',
          trend: []
        }
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => mockResponse
      });

      // Act
      const result = await adapter.getTrend('30d');

      // Assert
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('period=30d'),
        expect.any(Object)
      );
    });

    it('should return unavailable on API error', async () => {
      // Arrange
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500
      });

      // Act
      const result = await adapter.getTrend('7d');

      // Assert
      expect(result.available).toBe(false);
    });

    it('should return unavailable on invalid response', async () => {
      // Arrange
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ ok: true, data: undefined })
      });

      // Act
      const result = await adapter.getTrend('7d');

      // Assert
      expect(result.available).toBe(false);
    });

    it('should return unavailable on network error', async () => {
      // Arrange
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      // Act
      const result = await adapter.getTrend('7d');

      // Assert
      expect(result.available).toBe(false);
    });
  });

  describe('violationsToFindings', () => {
    it('should convert violations array to findings', () => {
      // Arrange
      const violations = [
        {
          id: 'v1',
          type: 'function-size',
          severity: 'high',
          file: 'src/main.ts',
          line: 10,
          column: 5,
          message: 'Function too large',
          category: 'complexity',
          source: 'cleancode',
          recommendation: 'Refactor'
        }
      ];

      // Act
      const result = adapter.violationsToFindings(violations);

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('v1');
      expect(result[0].category).toBe('cleancode');
      expect(result[0].severity).toBe('high');
    });

    it('should map security violations to security category', () => {
      // Arrange
      const violations = [
        {
          id: 'v1',
          type: 'hardcoded-secret',
          severity: 'critical',
          file: 'src/main.ts',
          line: 10,
          column: 0,
          message: 'Hardcoded secret found',
          category: 'security',
          source: 'cleancode',
          recommendation: 'Use env vars'
        }
      ];

      // Act
      const result = adapter.violationsToFindings(violations);

      // Assert
      expect(result[0].category).toBe('security');
      expect(result[0].severity).toBe('critical');
    });

    it('should map performance violations to quality category', () => {
      // Arrange
      const violations = [
        {
          id: 'v1',
          type: 'unnecessary-loop',
          severity: 'medium',
          file: 'src/main.ts',
          line: 10,
          column: 0,
          message: 'Unnecessary loop',
          category: 'performance',
          source: 'cleancode',
          recommendation: 'Use map instead'
        }
      ];

      // Act
      const result = adapter.violationsToFindings(violations);

      // Assert
      expect(result[0].category).toBe('quality');
    });

    it('should handle violations without file location', () => {
      // Arrange
      const violations = [
        {
          id: 'v1',
          type: 'general',
          severity: 'low',
          message: 'General violation',
          category: 'architecture',
          source: 'cleancode',
          recommendation: 'Review'
        }
      ];

      // Act
      const result = adapter.violationsToFindings(violations);

      // Assert
      expect(result[0].location).toBeUndefined();
    });

    it('should convert empty violations array', () => {
      // Arrange
      const violations: any[] = [];

      // Act
      const result = adapter.violationsToFindings(violations);

      // Assert
      expect(result).toEqual([]);
    });

    it('should handle unknown categories by defaulting to cleancode', () => {
      // Arrange
      const violations = [
        {
          id: 'v1',
          type: 'unknown',
          severity: 'low',
          file: 'src/main.ts',
          line: 10,
          column: 0,
          message: 'Unknown violation',
          category: 'unknown_category',
          source: 'cleancode',
          recommendation: 'Review'
        }
      ];

      // Act
      const result = adapter.violationsToFindings(violations);

      // Assert
      expect(result[0].category).toBe('cleancode');
    });

    it('should map info severity to low', () => {
      // Arrange
      const violations = [
        {
          id: 'v1',
          type: 'info',
          severity: 'info',
          file: 'src/main.ts',
          line: 10,
          column: 0,
          message: 'Info message',
          category: 'complexity',
          source: 'cleancode',
          recommendation: 'Review'
        }
      ];

      // Act
      const result = adapter.violationsToFindings(violations);

      // Assert
      expect(result[0].severity).toBe('low');
    });

    it('should preserve violation ids and messages', () => {
      // Arrange
      const violations = [
        {
          id: 'unique-id-123',
          type: 'some-type',
          severity: 'medium',
          file: 'path/to/file.ts',
          line: 42,
          column: 15,
          message: 'Custom violation message',
          category: 'complexity',
          source: 'cleancode',
          recommendation: 'Custom recommendation'
        }
      ];

      // Act
      const result = adapter.violationsToFindings(violations);

      // Assert
      expect(result[0].id).toBe('unique-id-123');
      expect(result[0].message).toBe('Custom violation message');
      expect(result[0].recommendation).toBe('Custom recommendation');
    });
  });
});
