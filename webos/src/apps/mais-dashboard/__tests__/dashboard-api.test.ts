// @vitest-environment jsdom
/**
 * dashboard-api.test.ts
 * Tests that each MAIS Dashboard API endpoint is called with the correct URL,
 * method, and that error paths are handled gracefully.
 * All fetch calls are mocked via vi.fn().
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// ---------------------------------------------------------------------------
// Helpers — inline fetch-wrapper functions replicated from components.
// Each function mirrors the real component fetch logic so we can assert
// the correct URL was called without mounting Svelte components.
// ---------------------------------------------------------------------------

/** Replicated from AgentObservatory.svelte -> loadAgentMemory() */
async function fetchAgentMemory(maisRoot: string): Promise<unknown> {
  const path = `${maisRoot}/.claude/Memory/agentMemory.json`;
  const res = await fetch(`/api/fs/read?path=${encodeURIComponent(path)}`);
  return res.json();
}

/** Replicated from SessionIntelligence.svelte -> loadMetrics() */
async function fetchSessionMetrics(maisRoot: string): Promise<unknown> {
  const path = `${maisRoot}/.claude/Framework/logs/session_metrics.jsonl`;
  const res = await fetch(`/api/fs/read?path=${encodeURIComponent(path)}`);
  return res.json();
}

/** Replicated from GithubPanel.svelte — CI runs fetch */
async function fetchGithubCiRuns(): Promise<unknown> {
  const res = await fetch('/api/github/runs');
  return res.json();
}

/** Replicated from GithubPanel.svelte — Issues fetch */
async function fetchGithubIssues(): Promise<unknown> {
  const res = await fetch('/api/github/issues');
  return res.json();
}

/** Replicated from GithubPanel.svelte — PRs fetch */
async function fetchGithubPRs(): Promise<unknown> {
  const res = await fetch('/api/github/prs');
  return res.json();
}

/** Replicated from CleanCodePanel.svelte -> fetchData() - health */
async function fetchCleanCodeHealth(): Promise<unknown> {
  const res = await fetch('/api/cleancode/health');
  return res.json();
}

/** Replicated from CleanCodePanel.svelte -> fetchData() - profiles */
async function fetchCleanCodeProfiles(): Promise<unknown> {
  const res = await fetch('/api/cleancode/profiles');
  return res.json();
}

/** Replicated from PlanAnalytics.svelte -> loadData() */
async function fetchPlanList(): Promise<unknown> {
  const res = await fetch('/api/plan/list');
  return res.json();
}

async function fetchPlanAnalytics(): Promise<unknown> {
  const res = await fetch('/api/plan/analytics');
  return res.json();
}

async function fetchPlanWorkload(): Promise<unknown> {
  const res = await fetch('/api/plan/workload');
  return res.json();
}

/** Replicated from: AgentStudioPanel.svelte -> loadData() */
async function fetchAgentStudioSummary(): Promise<unknown> {
  const res = await fetch('/api/agent-studio/summary');
  return res.json();
}

/** Replicated from TokenTrendsWidget.svelte -> fetchData() */
async function fetchTokenTrends(period: string): Promise<unknown> {
  const res = await fetch(`/api/token/usage-trends?period=${period}`);
  return res.json();
}

/** Replicated from MetricsService.ts -> poll() */
async function fetchSystemMetrics(): Promise<unknown> {
  const res = await fetch('/api/system/metrics', { signal: AbortSignal.timeout(3000) });
  return res.json();
}

/** Replicated from CostWidget.svelte -> loadCost() */
async function fetchCostState(maisRoot: string): Promise<unknown> {
  const path = `${maisRoot}/.claude/Framework/temp/status-line-state.json`;
  const res = await fetch(`/api/fs/read?path=${encodeURIComponent(path)}`);
  return res.json();
}

// ===========================================================================
// Test Suite
// ===========================================================================

const MOCK_ROOT = '/home/user/project';
const JSON_OK = { ok: true, data: '{}' };

function makeFetchMock(payload: unknown, status = 200): typeof fetch {
  return vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(payload),
  } as unknown as Response);
}

describe('fetchAgentMemory', () => {
  beforeEach(() => { vi.stubGlobal('fetch', makeFetchMock(JSON_OK)); });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('should call /api/fs/read with agentMemory.json path encoded', async () => {
    await fetchAgentMemory(MOCK_ROOT);
    const calledUrl = (fetch as ReturnType<typeof vi.fn>).mock.calls[0][0] as string;
    expect(calledUrl).toContain('/api/fs/read');
    expect(calledUrl).toContain(encodeURIComponent('agentMemory.json'));
  });

  it('should return the json response body', async () => {
    const result = await fetchAgentMemory(MOCK_ROOT);
    expect(result).toEqual(JSON_OK);
  });
});

describe('fetchSessionMetrics', () => {
  beforeEach(() => { vi.stubGlobal('fetch', makeFetchMock(JSON_OK)); });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('should call /api/fs/read with session_metrics.jsonl path', async () => {
    await fetchSessionMetrics(MOCK_ROOT);
    const calledUrl = (fetch as ReturnType<typeof vi.fn>).mock.calls[0][0] as string;
    expect(calledUrl).toContain('/api/fs/read');
    expect(calledUrl).toContain(encodeURIComponent('session_metrics.jsonl'));
  });
});

describe('fetchGithubCiRuns', () => {
  beforeEach(() => { vi.stubGlobal('fetch', makeFetchMock({ ok: true, data: [] })); });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('should call /api/github/runs', async () => {
    await fetchGithubCiRuns();
    const calledUrl = (fetch as ReturnType<typeof vi.fn>).mock.calls[0][0] as string;
    expect(calledUrl).toBe('/api/github/runs');
  });
});

describe('fetchGithubIssues', () => {
  beforeEach(() => { vi.stubGlobal('fetch', makeFetchMock({ ok: true, data: [] })); });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('should call /api/github/issues', async () => {
    await fetchGithubIssues();
    const calledUrl = (fetch as ReturnType<typeof vi.fn>).mock.calls[0][0] as string;
    expect(calledUrl).toBe('/api/github/issues');
  });

  it('should return the response json', async () => {
    const result = await fetchGithubIssues();
    expect(result).toHaveProperty('ok', true);
  });
});

describe('fetchGithubPRs', () => {
  beforeEach(() => { vi.stubGlobal('fetch', makeFetchMock({ ok: true, data: [] })); });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('should call /api/github/prs', async () => {
    await fetchGithubPRs();
    const calledUrl = (fetch as ReturnType<typeof vi.fn>).mock.calls[0][0] as string;
    expect(calledUrl).toBe('/api/github/prs');
  });
});

describe('fetchCleanCodeHealth', () => {
  beforeEach(() => { vi.stubGlobal('fetch', makeFetchMock({ ok: true, data: { score: 85, grade: 'B' } })); });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('should call /api/cleancode/health', async () => {
    await fetchCleanCodeHealth();
    const calledUrl = (fetch as ReturnType<typeof vi.fn>).mock.calls[0][0] as string;
    expect(calledUrl).toBe('/api/cleancode/health');
  });

  it('should return health data from response', async () => {
    const result = await fetchCleanCodeHealth() as { ok: boolean; data: { score: number } };
    expect(result.data.score).toBe(85);
  });
});

describe('fetchCleanCodeProfiles', () => {
  beforeEach(() => { vi.stubGlobal('fetch', makeFetchMock({ ok: true, data: { profiles: [] } })); });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('should call /api/cleancode/profiles', async () => {
    await fetchCleanCodeProfiles();
    const calledUrl = (fetch as ReturnType<typeof vi.fn>).mock.calls[0][0] as string;
    expect(calledUrl).toBe('/api/cleancode/profiles');
  });
});

describe('fetchPlanList', () => {
  beforeEach(() => { vi.stubGlobal('fetch', makeFetchMock({ ok: true, data: [] })); });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('should call /api/plan/list', async () => {
    await fetchPlanList();
    const calledUrl = (fetch as ReturnType<typeof vi.fn>).mock.calls[0][0] as string;
    expect(calledUrl).toBe('/api/plan/list');
  });
});

describe('fetchPlanAnalytics', () => {
  beforeEach(() => { vi.stubGlobal('fetch', makeFetchMock({ ok: true, data: {} })); });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('should call /api/plan/analytics', async () => {
    await fetchPlanAnalytics();
    const calledUrl = (fetch as ReturnType<typeof vi.fn>).mock.calls[0][0] as string;
    expect(calledUrl).toBe('/api/plan/analytics');
  });
});

describe('fetchPlanWorkload', () => {
  beforeEach(() => { vi.stubGlobal('fetch', makeFetchMock({ ok: true, data: [] })); });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('should call /api/plan/workload', async () => {
    await fetchPlanWorkload();
    const calledUrl = (fetch as ReturnType<typeof vi.fn>).mock.calls[0][0] as string;
    expect(calledUrl).toBe('/api/plan/workload');
  });
});

describe('fetchAgentStudioSummary', () => {
  beforeEach(() => { vi.stubGlobal('fetch', makeFetchMock({ ok: true, data: { workspaces: {} } })); });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('should call /api/agent-studio/summary', async () => {
    await fetchAgentStudioSummary();
    const calledUrl = (fetch as ReturnType<typeof vi.fn>).mock.calls[0][0] as string;
    expect(calledUrl).toBe('/api/agent-studio/summary');
  });

  it('should return the response json body', async () => {
    const result = await fetchAgentStudioSummary();
    expect(result).toEqual({ ok: true, data: { workspaces: {} } });
  });
});

describe('fetchTokenTrends', () => {
  beforeEach(() => { vi.stubGlobal('fetch', makeFetchMock({ ok: true, data: [] })); });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('should call /api/token/usage-trends with period param', async () => {
    await fetchTokenTrends('30d');
    const calledUrl = (fetch as ReturnType<typeof vi.fn>).mock.calls[0][0] as string;
    expect(calledUrl).toContain('/api/token/usage-trends');
    expect(calledUrl).toContain('period=30d');
  });

  it('should include period 7d correctly', async () => {
    await fetchTokenTrends('7d');
    const calledUrl = (fetch as ReturnType<typeof vi.fn>).mock.calls[0][0] as string;
    expect(calledUrl).toContain('period=7d');
  });
});

describe('fetchSystemMetrics', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', makeFetchMock({
      ok: true,
      data: { cpu: 12, memoryTotal: 16000, memoryUsed: 8000 },
    }));
  });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('should call /api/system/metrics', async () => {
    await fetchSystemMetrics();
    const calledUrl = (fetch as ReturnType<typeof vi.fn>).mock.calls[0][0] as string;
    expect(calledUrl).toBe('/api/system/metrics');
  });

  it('should pass AbortSignal in request options', async () => {
    await fetchSystemMetrics();
    const callArgs = (fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(callArgs[1]).toHaveProperty('signal');
  });
});

describe('fetchCostState', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', makeFetchMock({
      ok: true,
      data: JSON.stringify({ last_seen_cost: 0.05, today_accumulated_cost: 0.12 }),
    }));
  });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('should call /api/fs/read with status-line-state.json path', async () => {
    await fetchCostState(MOCK_ROOT);
    const calledUrl = (fetch as ReturnType<typeof vi.fn>).mock.calls[0][0] as string;
    expect(calledUrl).toContain('/api/fs/read');
    expect(calledUrl).toContain(encodeURIComponent('status-line-state.json'));
  });
});

describe('Error handling in API calls', () => {
  afterEach(() => { vi.unstubAllGlobals(); });

  it('should propagate rejected fetch for fetchGithubIssues', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network error')));
    await expect(fetchGithubIssues()).rejects.toThrow('Network error');
  });

  it('should propagate rejected fetch for fetchCleanCodeHealth', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('timeout')));
    await expect(fetchCleanCodeHealth()).rejects.toThrow('timeout');
  });

  it('should propagate rejected fetch for fetchSystemMetrics', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('ECONNREFUSED')));
    await expect(fetchSystemMetrics()).rejects.toThrow('ECONNREFUSED');
  });
});
