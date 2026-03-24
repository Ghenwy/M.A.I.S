// @vitest-environment jsdom
/**
 * githubApi.test.ts
 * Tests for GitHub API client module.
 * BDD/AAA pattern: each test has distinct setup, invocation, and assertions.
 * All fetch calls are mocked via vi.stubGlobal('fetch', vi.fn()).
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('../../../../services/CsrfService', () => ({
  fetchWithCsrf: vi.fn((url: string, options?: RequestInit) => fetch(url, options)),
}));

import {
  githubApi,
  formatDate,
  shortSha,
  ensureContrast,
  type CiRun,
  type Issue,
  type PR,
  type Branch,
  type Milestone,
  type DoraData,
  type WeekData,
} from '../githubApi';

// ===========================================================================
// Test helpers
// ===========================================================================

/**
 * Mock fetch response builder.
 * Creates a Response-like object with ok status and json payload.
 */
function makeFetchResponse(payload: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(payload),
  } as unknown as Response;
}

// ===========================================================================
// Test Suite
// ===========================================================================

describe('githubApi.getCi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should return array of CI runs on successful response', async () => {
    // Arrange
    const mockRuns: CiRun[] = [
      {
        id: 1,
        name: 'test-suite',
        head_branch: 'main',
        status: 'completed',
        conclusion: 'success',
        created_at: '2026-03-20T10:00:00Z',
      },
    ];
    const mockResponse = makeFetchResponse(mockRuns);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(mockResponse));

    // Act
    const result = await githubApi.getCi();

    // Assert
    expect(result).toEqual(mockRuns);
    expect(fetch).toHaveBeenCalledWith('/api/github/ci');
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('should return empty array when response has ok=false', async () => {
    // Arrange
    const mockResponse = makeFetchResponse({ ok: false, error: 'Not configured' });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(mockResponse));

    // Act
    const result = await githubApi.getCi();

    // Assert
    expect(result).toEqual([]);
  });

  it('should return empty array when fetch returns runs array directly', async () => {
    // Arrange
    const mockRuns: CiRun[] = [];
    const mockResponse = makeFetchResponse(mockRuns);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(mockResponse));

    // Act
    const result = await githubApi.getCi();

    // Assert
    expect(result).toEqual([]);
  });
});

describe('githubApi.rerunCi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should return true when rerun succeeds', async () => {
    // Arrange
    const mockResponse = makeFetchResponse({ ok: true });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(mockResponse));

    // Act
    const result = await githubApi.rerunCi(123);

    // Assert
    expect(result).toBe(true);
    expect(fetch).toHaveBeenCalledWith('/api/github/ci/123/rerun', { method: 'POST' });
  });

  it('should return false when ok property is not true', async () => {
    // Arrange
    const mockResponse = makeFetchResponse({ ok: false });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(mockResponse));

    // Act
    const result = await githubApi.rerunCi(456);

    // Assert
    expect(result).toBe(false);
  });

  it('should return false when response omits ok property', async () => {
    // Arrange
    const mockResponse = makeFetchResponse({});
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(mockResponse));

    // Act
    const result = await githubApi.rerunCi(789);

    // Assert
    expect(result).toBe(false);
  });
});

describe('githubApi.getIssues', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should return array of issues on successful response', async () => {
    // Arrange
    const mockIssues: Issue[] = [
      {
        number: 1,
        title: 'Bug: crash on startup',
        state: 'open',
        created_at: '2026-03-01T00:00:00Z',
        labels: [{ name: 'bug', color: 'ff0000' }],
      },
    ];
    const mockResponse = makeFetchResponse(mockIssues);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(mockResponse));

    // Act
    const result = await githubApi.getIssues();

    // Assert
    expect(result).toEqual(mockIssues);
    expect(fetch).toHaveBeenCalledWith('/api/github/issues');
  });

  it('should return empty array when API returns error response', async () => {
    // Arrange
    const mockResponse = makeFetchResponse({ ok: false, error: 'Unauthorized' });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(mockResponse));

    // Act
    const result = await githubApi.getIssues();

    // Assert
    expect(result).toEqual([]);
  });

  it('should include html_url when present in response', async () => {
    // Arrange
    const mockIssues: Issue[] = [
      {
        number: 5,
        title: 'Feature request',
        state: 'closed',
        created_at: '2026-02-01T00:00:00Z',
        html_url: 'https://github.com/org/repo/issues/5',
        labels: [],
      },
    ];
    const mockResponse = makeFetchResponse(mockIssues);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(mockResponse));

    // Act
    const result = await githubApi.getIssues();

    // Assert
    expect(result[0]).toHaveProperty('html_url', 'https://github.com/org/repo/issues/5');
  });
});

describe('githubApi.createIssue', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should POST to /api/github/issues with title and body', async () => {
    // Arrange
    const mockResponse = makeFetchResponse({ ok: true });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(mockResponse));

    // Act
    const result = await githubApi.createIssue('Test Title', 'Test Body');

    // Assert
    expect(result).toBe(true);
    const calls = (fetch as ReturnType<typeof vi.fn>).mock.calls;
    expect(calls[0][0]).toBe('/api/github/issues');
    expect(calls[0][1]).toEqual({
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Test Title', body: 'Test Body', labels: undefined }),
    });
  });

  it('should trim whitespace from title and body', async () => {
    // Arrange
    const mockResponse = makeFetchResponse({ ok: true });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(mockResponse));

    // Act
    await githubApi.createIssue('  Spaced Title  ', '  Spaced Body  ', '  label1  ');

    // Assert
    const calls = (fetch as ReturnType<typeof vi.fn>).mock.calls;
    const body = JSON.parse(calls[0][1].body as string);
    expect(body.title).toBe('Spaced Title');
    expect(body.body).toBe('Spaced Body');
    expect(body.labels).toBe('label1');
  });

  it('should return false when ok is false', async () => {
    // Arrange
    const mockResponse = makeFetchResponse({ ok: false });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(mockResponse));

    // Act
    const result = await githubApi.createIssue('Title', 'Body');

    // Assert
    expect(result).toBe(false);
  });

  it('should return true when ok is not explicitly false', async () => {
    // Arrange
    const mockResponse = makeFetchResponse({});
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(mockResponse));

    // Act
    const result = await githubApi.createIssue('Title');

    // Assert
    expect(result).toBe(true);
  });
});

describe('githubApi.getPRs', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should return array of PRs on successful response', async () => {
    // Arrange
    const mockPRs: PR[] = [
      {
        number: 10,
        title: 'Feature: new dashboard',
        state: 'open',
        head: { ref: 'feature/dashboard' },
        base: { ref: 'main' },
        created_at: '2026-03-15T00:00:00Z',
      },
    ];
    const mockResponse = makeFetchResponse(mockPRs);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(mockResponse));

    // Act
    const result = await githubApi.getPRs();

    // Assert
    expect(result).toEqual(mockPRs);
    expect(fetch).toHaveBeenCalledWith('/api/github/prs');
  });

  it('should return empty array on error response', async () => {
    // Arrange
    const mockResponse = makeFetchResponse({ ok: false });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(mockResponse));

    // Act
    const result = await githubApi.getPRs();

    // Assert
    expect(result).toEqual([]);
  });
});

describe('githubApi.getBranches', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should return array of branches', async () => {
    // Arrange
    const mockBranches: Branch[] = [
      {
        name: 'main',
        protected: true,
        commit: { sha: 'abc123def456' },
      },
    ];
    const mockResponse = makeFetchResponse(mockBranches);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(mockResponse));

    // Act
    const result = await githubApi.getBranches();

    // Assert
    expect(result).toEqual(mockBranches);
    expect(fetch).toHaveBeenCalledWith('/api/github/branches');
  });

  it('should return empty array on error', async () => {
    // Arrange
    const mockResponse = makeFetchResponse({ ok: false });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(mockResponse));

    // Act
    const result = await githubApi.getBranches();

    // Assert
    expect(result).toEqual([]);
  });
});

describe('githubApi.getMilestones', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should return array of milestones', async () => {
    // Arrange
    const mockMilestones: Milestone[] = [
      {
        number: 1,
        title: 'v1.0.0',
        state: 'open',
        open_issues: 5,
        closed_issues: 10,
        due_on: '2026-06-01',
      },
    ];
    const mockResponse = makeFetchResponse(mockMilestones);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(mockResponse));

    // Act
    const result = await githubApi.getMilestones();

    // Assert
    expect(result).toEqual(mockMilestones);
    expect(fetch).toHaveBeenCalledWith('/api/github/milestones');
  });

  it('should return empty array on error', async () => {
    // Arrange
    const mockResponse = makeFetchResponse({ ok: false });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(mockResponse));

    // Act
    const result = await githubApi.getMilestones();

    // Assert
    expect(result).toEqual([]);
  });
});

describe('githubApi.getDora', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should return DORA data on success', async () => {
    // Arrange
    const mockDora: DoraData = {
      deploymentFrequency: 5,
      leadTime: 2.5,
      changeFailureRate: 0.1,
      mttr: 1.2,
      grade: 'A',
    };
    const mockResponse = makeFetchResponse({ data: mockDora });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(mockResponse));

    // Act
    const result = await githubApi.getDora();

    // Assert
    expect(result).toEqual(mockDora);
    expect(fetch).toHaveBeenCalledWith('/api/github/dora');
  });

  it('should return null on error response', async () => {
    // Arrange
    const mockResponse = makeFetchResponse({ ok: false });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(mockResponse));

    // Act
    const result = await githubApi.getDora();

    // Assert
    expect(result).toBe(null);
  });
});

describe('githubApi.getVelocity', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should return velocity weeks array', async () => {
    // Arrange
    const mockVelocity: WeekData[] = [
      { week: '2026-03-16', opened: 5, closed: 3 },
    ];
    const mockResponse = makeFetchResponse({ data: { weeks: mockVelocity } });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(mockResponse));

    // Act
    const result = await githubApi.getVelocity();

    // Assert
    expect(result).toEqual(mockVelocity);
    expect(fetch).toHaveBeenCalledWith('/api/github/issue-velocity');
  });

  it('should return null when weeks missing', async () => {
    // Arrange
    const mockResponse = makeFetchResponse({});
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(mockResponse));

    // Act
    const result = await githubApi.getVelocity();

    // Assert
    expect(result).toBe(null);
  });

  it('should return null on error response', async () => {
    // Arrange
    const mockResponse = makeFetchResponse({ ok: false });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(mockResponse));

    // Act
    const result = await githubApi.getVelocity();

    // Assert
    expect(result).toBe(null);
  });
});

describe('githubApi.getAnalytics', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should return analytics rows array', async () => {
    // Arrange
    const mockRows = [{ metric: 'deployments', value: 42 }];
    const mockResponse = makeFetchResponse({ data: { rows: mockRows } });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(mockResponse));

    // Act
    const result = await githubApi.getAnalytics();

    // Assert
    expect(result).toEqual(mockRows);
    expect(fetch).toHaveBeenCalledWith('/api/github/analytics');
  });

  it('should return null when rows missing', async () => {
    // Arrange
    const mockResponse = makeFetchResponse({});
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(mockResponse));

    // Act
    const result = await githubApi.getAnalytics();

    // Assert
    expect(result).toBe(null);
  });
});

describe('formatDate', () => {
  it('should format valid ISO date string', () => {
    // Act
    const result = formatDate('2026-03-20T10:30:00Z');

    // Assert
    expect(result).toMatch(/\w+\s+\d+,\s+\d+/); // "Mar 20, 2026" format
    expect(result).toContain('2026');
  });

  it('should handle invalid date string gracefully', () => {
    // Arrange - JavaScript's Date constructor creates Invalid Date for bad input
    // Act
    const result = formatDate('invalid-date');

    // Assert - formatDate returns the result of toLocaleDateString, which gives "Invalid Date"
    expect(result).toBeTruthy();
    expect(typeof result).toBe('string');
  });

  it('should handle empty string with Date constructor', () => {
    // Arrange - new Date('') actually creates epoch date
    // Act
    const result = formatDate('');

    // Assert - will format as valid date (epoch)
    expect(result).toBeTruthy();
    expect(typeof result).toBe('string');
  });
});

describe('shortSha', () => {
  it('should return first 7 chars of SHA', () => {
    // Act
    const result = shortSha('abc123def456ghi789');

    // Assert
    expect(result).toBe('abc123d');
  });

  it('should return empty string when SHA is undefined', () => {
    // Act
    const result = shortSha(undefined);

    // Assert
    expect(result).toBe('');
  });

  it('should return full string if shorter than 7 chars', () => {
    // Act
    const result = shortSha('abc');

    // Assert
    expect(result).toBe('abc');
  });
});

describe('ensureContrast', () => {
  it('should return darkened RGB for light hex colors', () => {
    // Arrange: light yellow
    // Act
    const result = ensureContrast('FFFF00');

    // Assert: should return darkened RGB version
    expect(result).toContain('rgb(');
    expect(result).not.toBe('#FFFF00');
  });

  it('should return original hex for dark colors', () => {
    // Arrange: dark color (low luminance)
    // Act
    const result = ensureContrast('000000');

    // Assert
    expect(result).toBe('#000000');
  });

  it('should return RGB for white color', () => {
    // Arrange
    // Act
    const result = ensureContrast('FFFFFF');

    // Assert: white is bright, should return darkened RGB
    expect(result).toContain('rgb(');
  });

  it('should handle red color appropriately', () => {
    // Arrange
    // Act
    const result = ensureContrast('FF0000');

    // Assert: should apply contrast adjustment
    expect(result).toBeTruthy();
  });
});

describe('Error handling in githubApi methods', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('should handle fetch rejection in getCi', async () => {
    // Arrange
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network error')));

    // Act & Assert
    await expect(githubApi.getCi()).rejects.toThrow('Network error');
  });

  it('should handle fetch rejection in getIssues', async () => {
    // Arrange
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('timeout')));

    // Act & Assert
    await expect(githubApi.getIssues()).rejects.toThrow('timeout');
  });

  it('should handle fetch rejection in getDora', async () => {
    // Arrange
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('DNS resolution failed')));

    // Act & Assert
    await expect(githubApi.getDora()).rejects.toThrow('DNS resolution failed');
  });

  it('should handle invalid JSON in response', async () => {
    // Arrange
    const mockResponse = {
      ok: true,
      json: vi.fn().mockRejectedValue(new Error('Invalid JSON')),
    } as unknown as Response;
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(mockResponse));

    // Act & Assert
    await expect(githubApi.getCi()).rejects.toThrow('Invalid JSON');
  });
});
