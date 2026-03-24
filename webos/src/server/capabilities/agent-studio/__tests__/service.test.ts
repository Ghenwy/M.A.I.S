// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { buildAgentStudioSummaryPayload } from '../service';

function createFsStub(existingPaths: string[]) {
  const entries = new Set(existingPaths);
  return {
    existsSync(targetPath: string) {
      return entries.has(targetPath);
    },
  };
}

function createParserLoaderStub(records: Record<string, unknown>) {
  return (parserPath: string) => {
    const resolved = records[parserPath];
    if (resolved instanceof Error) {
      throw resolved;
    }
    if (!resolved) {
      throw new Error(`No parser stub for ${parserPath}`);
    }
    return resolved as { buildDashboardData: (workspacePath: string) => Record<string, unknown> };
  };
}

const V1_WORKSPACE = '/repo/.claude/skills/mais-agent-studio-workspace';
const V1_PARSER = '/repo/.claude/skills/mais-agent-studio/scripts/dashboard-parser.js';
const V2_WORKSPACE = '/repo/.claude/skills/mais-agent-studio-workspacev2';
const V2_PARSER = '/repo/.claude/skills/mais-agent-studiov2/scripts/dashboard-parser.js';

const V1_DASHBOARD = {
  currentVersion: 'v1.2.2',
  totalIterations: 2,
  totalEvals: 6,
  globalPassRate: 0.91,
  iterations: [
    {
      iteration: 1,
      timestamp: '2026-03-12T00:00:00Z',
      skillVersion: 'v1.2.1',
      runSummary: {
        with_skill_v1_2_1: {
          pass_rate: { mean: 0.88 },
          time_seconds: { mean: 402.9 },
          tokens: { mean: 79851 },
        },
      },
    },
    {
      iteration: 2,
      timestamp: '2026-03-13T00:00:00Z',
      skillVersion: 'v1.2.2',
      runSummary: {
        with_skill_v1_2_2: {
          pass_rate: { mean: 0.91 },
          time_seconds: { mean: 509.8 },
          tokens: { mean: 87535 },
        },
      },
    },
  ],
  agents: [
    {
      name: 'mais_back_worker_one',
      tier: 'emerald',
      evalCount: 2,
      lastPassRate: 0.91,
      lastGrade: 'A',
      iterationsEvaluated: [1, 2],
    },
  ],
};

const V2_DASHBOARD = {
  currentVersion: 'v2.0.0',
  totalIterations: 3,
  totalEvals: 9,
  globalPassRate: 0.94,
  meanConfidence: 68,
  originStats: {
    imported: 2,
    native: 1,
    unknown: 0,
  },
  iterations: [
    {
      iteration: 2,
      timestamp: '2026-03-12T00:00:00Z',
      skillVersion: 'v1.2.2',
      origin: 'v1-import',
      confidence: { score: 65 },
      runSummary: {
        with_skill_v1_2_2: {
          pass_rate: { mean: 0.91 },
          time_seconds: { mean: 509.8 },
          tokens: { mean: 87535 },
        },
      },
    },
    {
      iteration: 3,
      timestamp: '2026-03-13T12:00:00Z',
      skillVersion: 'v2.0.0',
      origin: 'v2-native',
      confidence: { score: 71 },
      runSummary: {
        with_skill_v2_0_0: {
          pass_rate: { mean: 0.94 },
          time_seconds: { mean: 612.2 },
          tokens: { mean: 99123 },
        },
      },
    },
  ],
  agents: [
    {
      name: 'mais_cto',
      tier: 'challenger',
      evalCount: 2,
      lastPassRate: 0.94,
      lastGrade: 'S',
      iterationsEvaluated: [2, 3],
      lastOrigin: 'v2-native',
      lastConfidence: 71,
    },
  ],
};

describe('buildAgentStudioSummaryPayload', () => {
  it('normalizes v1 and v2 into a common contract and computes deltas', () => {
    const payload = buildAgentStudioSummaryPayload('/repo', {
      fsLike: createFsStub([V1_WORKSPACE, V1_PARSER, V2_WORKSPACE, V2_PARSER]),
      parserLoader: createParserLoaderStub({
        [V1_PARSER]: { buildDashboardData: () => V1_DASHBOARD },
        [V2_PARSER]: { buildDashboardData: () => V2_DASHBOARD },
      }),
      now: () => '2026-03-13T12:30:00Z',
    });

    expect(payload.generatedAt).toBe('2026-03-13T12:30:00Z');
    expect(payload.refreshIntervalMs).toBe(90_000);

    expect(payload.workspaces.v1.status).toBe('ready');
    expect(payload.workspaces.v1.meanConfidence).toBeNull();
    expect(payload.workspaces.v1.originStats).toBeNull();
    expect(payload.workspaces.v1.latestRunSummary).toEqual({
      passRateMean: 0.91,
      timeMeanSeconds: 509.8,
      tokensMean: 87535,
    });

    expect(payload.workspaces.v2.status).toBe('ready');
    expect(payload.workspaces.v2.meanConfidence).toBe(68);
    expect(payload.workspaces.v2.originStats).toEqual({ imported: 2, native: 1 });
    expect(payload.workspaces.v2.iterationSeries[1]).toMatchObject({
      iteration: 3,
      version: 'v2.0.0',
      origin: 'v2-native',
      confidence: 71,
      passRate: 0.94,
    });

    expect(payload.deltas).toEqual({
      globalPassRate: 0.03,
      totalIterations: 1,
      totalEvals: 3,
    });
    expect(payload.warnings).toEqual([]);
  });

  it('returns missing status and warning when a workspace does not exist', () => {
    const payload = buildAgentStudioSummaryPayload('/repo', {
      fsLike: createFsStub([V1_WORKSPACE, V1_PARSER, V2_PARSER]),
      parserLoader: createParserLoaderStub({
        [V1_PARSER]: { buildDashboardData: () => V1_DASHBOARD },
        [V2_PARSER]: { buildDashboardData: () => V2_DASHBOARD },
      }),
      now: () => '2026-03-13T12:30:00Z',
    });

    expect(payload.workspaces.v1.status).toBe('ready');
    expect(payload.workspaces.v2.status).toBe('missing');
    expect(payload.workspaces.v2.warnings[0]).toContain('workspace missing');
    expect(payload.deltas).toEqual({
      globalPassRate: null,
      totalIterations: null,
      totalEvals: null,
    });
    expect(payload.warnings.some((entry) => entry.includes('v2'))).toBe(true);
  });

  it('returns error status when a parser throws and preserves the healthy workspace', () => {
    const payload = buildAgentStudioSummaryPayload('/repo', {
      fsLike: createFsStub([V1_WORKSPACE, V1_PARSER, V2_WORKSPACE, V2_PARSER]),
      parserLoader: createParserLoaderStub({
        [V1_PARSER]: new Error('parser exploded'),
        [V2_PARSER]: { buildDashboardData: () => V2_DASHBOARD },
      }),
      now: () => '2026-03-13T12:30:00Z',
    });

    expect(payload.workspaces.v1.status).toBe('error');
    expect(payload.workspaces.v1.warnings[0]).toContain('parser exploded');
    expect(payload.workspaces.v2.status).toBe('ready');
    expect(payload.warnings.some((entry) => entry.includes('v1'))).toBe(true);
  });
});
