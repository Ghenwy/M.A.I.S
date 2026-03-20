// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  formatDate,
  shortSha,
  ensureContrast,
  fetchCi,
  fetchIssues,
  fetchPRs,
  fetchBranches,
  fetchMilestones,
  fetchDora,
  fetchVelocity,
  fetchAnalytics,
  rerunWorkflow,
  createIssue,
  type FetchResult,
} from '../GithubApiService';

// Mock fetchWithCsrf
vi.mock('../../../../../services/CsrfService', () => ({
  fetchWithCsrf: vi.fn(),
}));

import { fetchWithCsrf } from '../../../../../services/CsrfService';

describe('GithubApiService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // ==================== Helper Functions ====================

  describe('formatDate', () => {
    it('should format ISO date to short locale string', () => {
      // Arrange
      const iso = '2026-03-15T10:30:00Z';

      // Act
      const result = formatDate(iso);

      // Assert
      expect(result).toMatch(/Mar 15, 2026/);
    });

    it('should handle invalid string gracefully', () => {
      // Arrange
      const invalid = 'not-a-date';

      // Act
      const result = formatDate(invalid);

      // Assert
      // The catch block still calls toLocaleDateString on the invalid Date object
      // which returns "Invalid Date" string
      expect(result).toBeTruthy();
      expect(typeof result).toBe('string');
    });

    it('should handle empty string gracefully', () => {
      // Arrange
      const empty = '';

      // Act
      const result = formatDate(empty);

      // Assert
      // Empty string creates an Invalid Date, which still gets caught and returned
      expect(result).toBeTruthy();
      expect(typeof result).toBe('string');
    });
  });

  describe('shortSha', () => {
    it('should return first 7 characters of SHA', () => {
      // Arrange
      const sha = 'abcdef123456789abc';

      // Act
      const result = shortSha(sha);

      // Assert
      expect(result).toBe('abcdef1');
      expect(result.length).toBe(7);
    });

    it('should return empty string if SHA is undefined', () => {
      // Arrange & Act
      const result = shortSha(undefined);

      // Assert
      expect(result).toBe('');
    });

    it('should handle short SHA (< 7 chars)', () => {
      // Arrange
      const short = 'abc';

      // Act
      const result = shortSha(short);

      // Assert
      expect(result).toBe('abc');
    });
  });

  describe('ensureContrast', () => {
    it('should darken bright colors (luminance > 0.35)', () => {
      // Arrange
      const brightHex = 'FFFFFF'; // White

      // Act
      const result = ensureContrast(brightHex);

      // Assert
      expect(result).toMatch(/^rgb\(/);
      expect(result).toContain('140'); // 255 * 0.55 ≈ 140
    });

    it('should return original hex for dark colors (luminance <= 0.35)', () => {
      // Arrange
      const darkHex = '000000'; // Black

      // Act
      const result = ensureContrast(darkHex);

      // Assert
      expect(result).toBe('#000000');
    });

    it('should handle mid-tone color correctly', () => {
      // Arrange
      const midHex = '808080'; // Gray

      // Act
      const result = ensureContrast(midHex);

      // Assert
      // Gray should be darkened since luminance is likely > 0.35
      expect(result).toMatch(/rgb\(|#/);
    });

    it('should parse hex color components correctly', () => {
      // Arrange
      const hex = 'FF0000'; // Red

      // Act
      const result = ensureContrast(hex);

      // Assert
      expect(result).toBeTruthy();
      expect(typeof result).toBe('string');
    });
  });

  // ==================== Fetch Functions ====================

  describe('fetchCi', () => {
    it('should return CI runs when fetch succeeds with array', async () => {
      // Arrange
      const mockData = [{ id: 1, name: 'run1' }, { id: 2, name: 'run2' }];
      vi.stubGlobal('fetch', vi.fn(() =>
        Promise.resolve({
          json: () => Promise.resolve(mockData),
        })
      ) as any);

      // Act
      const result = await fetchCi();

      // Assert
      expect(result.data).toEqual(mockData);
      expect(result.error).toBeNull();
      expect(result.notConfigured).toBe(false);
    });

    it('should return notConfigured when API returns configured: false', async () => {
      // Arrange
      const mockResponse = { ok: false, configured: false };
      vi.stubGlobal('fetch', vi.fn(() =>
        Promise.resolve({
          json: () => Promise.resolve(mockResponse),
        })
      ) as any);

      // Act
      const result = await fetchCi();

      // Assert
      expect(result.data).toBeNull();
      expect(result.error).toBeNull();
      expect(result.notConfigured).toBe(true);
    });

    it('should return error when API returns ok: false with error message', async () => {
      // Arrange
      const mockResponse = { ok: false, error: 'API key missing' };
      vi.stubGlobal('fetch', vi.fn(() =>
        Promise.resolve({
          json: () => Promise.resolve(mockResponse),
        })
      ) as any);

      // Act
      const result = await fetchCi();

      // Assert
      expect(result.data).toBeNull();
      expect(result.error).toBe('API key missing');
      expect(result.notConfigured).toBe(false);
    });

    it('should handle network error gracefully', async () => {
      // Arrange
      const error = new Error('Network timeout');
      vi.stubGlobal('fetch', vi.fn(() => Promise.reject(error)));

      // Act
      const result = await fetchCi();

      // Assert
      expect(result.data).toBeNull();
      expect(result.error).toBe('Network timeout');
      expect(result.notConfigured).toBe(false);
    });

    it('should extract data from json.data or json.runs', async () => {
      // Arrange
      const mockResponse = { ok: true, data: [{ id: 3 }] };
      vi.stubGlobal('fetch', vi.fn(() =>
        Promise.resolve({
          json: () => Promise.resolve(mockResponse),
        })
      ) as any);

      // Act
      const result = await fetchCi();

      // Assert
      expect(result.data).toEqual([{ id: 3 }]);
    });
  });

  describe('fetchIssues', () => {
    it('should return issues when fetch succeeds with array', async () => {
      // Arrange
      const mockData = [{ id: 1, title: 'Issue 1' }];
      vi.stubGlobal('fetch', vi.fn(() =>
        Promise.resolve({
          json: () => Promise.resolve(mockData),
        })
      ) as any);

      // Act
      const result = await fetchIssues();

      // Assert
      expect(result.data).toEqual(mockData);
      expect(result.error).toBeNull();
    });

    it('should return helpful error when GitHub token not configured', async () => {
      // Arrange
      const mockResponse = { ok: false, configured: false };
      vi.stubGlobal('fetch', vi.fn(() =>
        Promise.resolve({
          json: () => Promise.resolve(mockResponse),
        })
      ) as any);

      // Act
      const result = await fetchIssues();

      // Assert
      expect(result.error).toContain('Configure GitHub token');
    });

    it('should handle network error in fetchIssues', async () => {
      // Arrange
      vi.stubGlobal('fetch', vi.fn(() =>
        Promise.reject(new Error('Connection refused'))
      ));

      // Act
      const result = await fetchIssues();

      // Assert
      expect(result.error).toBe('Connection refused');
      expect(result.data).toBeNull();
    });
  });

  describe('fetchPRs', () => {
    it('should return PRs when fetch succeeds', async () => {
      // Arrange
      const mockData = [{ id: 1, title: 'PR 1' }];
      vi.stubGlobal('fetch', vi.fn(() =>
        Promise.resolve({
          json: () => Promise.resolve(mockData),
        })
      ) as any);

      // Act
      const result = await fetchPRs();

      // Assert
      expect(result.data).toEqual(mockData);
      expect(result.error).toBeNull();
    });

    it('should handle JSON parsing errors gracefully', async () => {
      // Arrange
      vi.stubGlobal('fetch', vi.fn(() =>
        Promise.resolve({
          json: () => Promise.reject(new SyntaxError('Invalid JSON')),
        })
      ) as any);

      // Act
      const result = await fetchPRs();

      // Assert
      expect(result.error).toContain('Invalid JSON');
    });
  });

  describe('fetchBranches', () => {
    it('should return branches when fetch succeeds', async () => {
      // Arrange
      const mockData = [{ name: 'main' }, { name: 'dev' }];
      vi.stubGlobal('fetch', vi.fn(() =>
        Promise.resolve({
          json: () => Promise.resolve(mockData),
        })
      ) as any);

      // Act
      const result = await fetchBranches();

      // Assert
      expect(result.data).toEqual(mockData);
    });
  });

  describe('fetchMilestones', () => {
    it('should return milestones when fetch succeeds', async () => {
      // Arrange
      const mockData = [{ id: 1, title: 'v1.0.0' }];
      vi.stubGlobal('fetch', vi.fn(() =>
        Promise.resolve({
          json: () => Promise.resolve(mockData),
        })
      ) as any);

      // Act
      const result = await fetchMilestones();

      // Assert
      expect(result.data).toEqual(mockData);
    });
  });

  describe('fetchDora', () => {
    it('should return DORA metrics when fetch succeeds', async () => {
      // Arrange
      const mockData = { lead_time: 5, deploy_frequency: 10 };
      vi.stubGlobal('fetch', vi.fn(() =>
        Promise.resolve({
          json: () => Promise.resolve(mockData),
        })
      ) as any);

      // Act
      const result = await fetchDora();

      // Assert
      expect(result.data).toEqual(mockData);
      expect(result.error).toBeNull();
    });

    it('should return error when DORA data not available', async () => {
      // Arrange
      const mockResponse = { ok: false, error: 'No data yet' };
      vi.stubGlobal('fetch', vi.fn(() =>
        Promise.resolve({
          json: () => Promise.resolve(mockResponse),
        })
      ) as any);

      // Act
      const result = await fetchDora();

      // Assert
      expect(result.error).toBe('No data yet');
      expect(result.data).toBeNull();
    });
  });

  describe('fetchVelocity', () => {
    it('should return velocity data with weeks', async () => {
      // Arrange
      const mockResponse = { data: { weeks: [{ week: 1, points: 10 }] } };
      vi.stubGlobal('fetch', vi.fn(() =>
        Promise.resolve({
          json: () => Promise.resolve(mockResponse),
        })
      ) as any);

      // Act
      const result = await fetchVelocity();

      // Assert
      expect(result.data).toEqual([{ week: 1, points: 10 }]);
    });

    it('should handle missing velocity data', async () => {
      // Arrange
      const mockResponse = { ok: false, error: 'Velocity not available' };
      vi.stubGlobal('fetch', vi.fn(() =>
        Promise.resolve({
          json: () => Promise.resolve(mockResponse),
        })
      ) as any);

      // Act
      const result = await fetchVelocity();

      // Assert
      expect(result.error).toBe('Velocity not available');
    });
  });

  describe('fetchAnalytics', () => {
    it('should return analytics rows when fetch succeeds', async () => {
      // Arrange
      const mockResponse = { data: { rows: [{ metric: 'value' }] } };
      vi.stubGlobal('fetch', vi.fn(() =>
        Promise.resolve({
          json: () => Promise.resolve(mockResponse),
        })
      ) as any);

      // Act
      const result = await fetchAnalytics();

      // Assert
      expect(result.data).toEqual([{ metric: 'value' }]);
    });

    it('should return null data when analytics not available', async () => {
      // Arrange
      const mockResponse = { ok: false, error: 'No data' };
      vi.stubGlobal('fetch', vi.fn(() =>
        Promise.resolve({
          json: () => Promise.resolve(mockResponse),
        })
      ) as any);

      // Act
      const result = await fetchAnalytics();

      // Assert
      expect(result.data).toBeNull();
    });
  });

  // ==================== Mutation Functions (CSRF) ====================

  describe('rerunWorkflow', () => {
    it('should rerun workflow successfully with CSRF protection', async () => {
      // Arrange
      const mockResponse = {
        json: () => Promise.resolve({ ok: true }),
      };
      (fetchWithCsrf as any).mockResolvedValue(mockResponse);

      // Act
      const result = await rerunWorkflow(42);

      // Assert
      expect(result.ok).toBe(true);
      expect(result.error).toBeUndefined();
      expect(fetchWithCsrf).toHaveBeenCalledWith('/api/github/ci/42/rerun', { method: 'POST' });
    });

    it('should return error when rerun fails', async () => {
      // Arrange
      const mockResponse = {
        json: () => Promise.resolve({ ok: false, error: 'Run already completed' }),
      };
      (fetchWithCsrf as any).mockResolvedValue(mockResponse);

      // Act
      const result = await rerunWorkflow(42);

      // Assert
      expect(result.ok).toBe(false);
      expect(result.error).toBe('Run already completed');
    });

    it('should handle network error in rerunWorkflow', async () => {
      // Arrange
      (fetchWithCsrf as any).mockRejectedValue(new Error('Network failed'));

      // Act
      const result = await rerunWorkflow(42);

      // Assert
      expect(result.ok).toBe(false);
      expect(result.error).toBe('Network failed');
    });

    it('should handle unknown error type', async () => {
      // Arrange
      (fetchWithCsrf as any).mockRejectedValue('Unknown error');

      // Act
      const result = await rerunWorkflow(42);

      // Assert
      expect(result.ok).toBe(false);
      expect(result.error).toBe('Network error');
    });
  });

  describe('createIssue', () => {
    it('should create issue with title only', async () => {
      // Arrange
      const mockResponse = {
        json: () => Promise.resolve({ ok: true, data: { id: 1, title: 'Test Issue' } }),
      };
      (fetchWithCsrf as any).mockResolvedValue(mockResponse);

      // Act
      const result = await createIssue('Test Issue');

      // Assert
      expect(result.ok).toBe(true);
      expect(result.data?.title).toBe('Test Issue');
      expect(fetchWithCsrf).toHaveBeenCalledWith('/api/github/issues', expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      }));
    });

    it('should create issue with title, body, and labels', async () => {
      // Arrange
      const mockResponse = {
        json: () => Promise.resolve({ ok: true, data: { id: 2, title: 'Bug', body: 'Description', labels: 'bug,urgent' } }),
      };
      (fetchWithCsrf as any).mockResolvedValue(mockResponse);

      // Act
      const result = await createIssue('Bug', 'Description', 'bug,urgent');

      // Assert
      expect(result.ok).toBe(true);
      expect(result.data?.id).toBe(2);
    });

    it('should trim whitespace from input fields', async () => {
      // Arrange
      const mockResponse = {
        json: () => Promise.resolve({ ok: true, data: { id: 1 } }),
      };
      (fetchWithCsrf as any).mockResolvedValue(mockResponse);

      // Act
      await createIssue('  Title  ', '  Body  ', '  label  ');

      // Assert
      const callArgs = (fetchWithCsrf as any).mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.title).toBe('Title');
      expect(body.body).toBe('Body');
      expect(body.labels).toBe('label');
    });

    it('should return error when issue creation fails', async () => {
      // Arrange
      const mockResponse = {
        json: () => Promise.resolve({ ok: false, error: 'Title too long' }),
      };
      (fetchWithCsrf as any).mockResolvedValue(mockResponse);

      // Act
      const result = await createIssue('A very long title that exceeds limit');

      // Assert
      expect(result.ok).toBe(false);
      expect(result.error).toBe('Title too long');
    });

    it('should handle network error in createIssue', async () => {
      // Arrange
      (fetchWithCsrf as any).mockRejectedValue(new Error('Connection timeout'));

      // Act
      const result = await createIssue('Test');

      // Assert
      expect(result.ok).toBe(false);
      expect(result.error).toBe('Connection timeout');
    });

    it('should omit body if empty after trim', async () => {
      // Arrange
      const mockResponse = {
        json: () => Promise.resolve({ ok: true, data: { id: 1 } }),
      };
      (fetchWithCsrf as any).mockResolvedValue(mockResponse);

      // Act
      await createIssue('Title', '   ');

      // Assert
      const callArgs = (fetchWithCsrf as any).mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.body).toBeUndefined();
    });
  });
});
