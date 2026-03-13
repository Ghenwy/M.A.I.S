import * as fs from 'node:fs';
import * as path from 'node:path';
import { createRequire } from 'node:module';
import type {
  AgentStudioSummaryPayload,
  StudioDeltaSummary,
  StudioIterationRow,
  StudioRunSummary,
  StudioTopAgent,
  StudioWorkspaceId,
  StudioWorkspaceSummary,
} from './types';

const require = createRequire(import.meta.url);
const REFRESH_INTERVAL_MS = 90_000;

interface DashboardParserModule {
  buildDashboardData: (workspacePath: string) => Record<string, unknown>;
}

interface FsLike {
  existsSync: (targetPath: string) => boolean;
}

interface ServiceDeps {
  fsLike: FsLike;
  parserLoader: (parserPath: string) => DashboardParserModule;
  now: () => string;
}

interface WorkspaceConfig {
  id: StudioWorkspaceId;
  label: string;
  skillName: string;
  workspaceRelativePath: string;
  parserRelativePath: string;
}

const WORKSPACE_CONFIGS: WorkspaceConfig[] = [
  {
    id: 'v1',
    label: 'MAIS Agent Studio v1',
    skillName: 'mais-agent-studio',
    workspaceRelativePath: '.claude/skills/mais-agent-studio-workspace',
    parserRelativePath: '.claude/skills/mais-agent-studio/scripts/dashboard-parser.js',
  },
  {
    id: 'v2',
    label: 'MAIS Agent Studio v2',
    skillName: 'mais-agent-studiov2',
    workspaceRelativePath: '.claude/skills/mais-agent-studio-workspacev2',
    parserRelativePath: '.claude/skills/mais-agent-studiov2/scripts/dashboard-parser.js',
  },
];

function defaultParserLoader(parserPath: string): DashboardParserModule {
  const mod = require(parserPath);
  if (!mod || typeof mod.buildDashboardData !== 'function') {
    throw new Error(`Invalid dashboard parser: ${parserPath}`);
  }
  return mod as DashboardParserModule;
}

function getDeps(overrides: Partial<ServiceDeps>): ServiceDeps {
  return {
    fsLike: overrides.fsLike ?? fs,
    parserLoader: overrides.parserLoader ?? defaultParserLoader,
    now: overrides.now ?? (() => new Date().toISOString()),
  };
}

function roundNumber(value: number, digits = 4): number {
  return Number(value.toFixed(digits));
}

function extractConfidenceScore(confidence: unknown): number | null {
  if (typeof confidence === 'number' && Number.isFinite(confidence)) return confidence;
  if (confidence && typeof confidence === 'object') {
    const score = (confidence as { score?: unknown }).score;
    if (typeof score === 'number' && Number.isFinite(score)) return score;
  }
  return null;
}

function extractPrimaryRunSummary(runSummary: unknown): StudioRunSummary {
  if (!runSummary || typeof runSummary !== 'object') {
    return { passRateMean: null, timeMeanSeconds: null, tokensMean: null };
  }

  const entries = Object.entries(runSummary as Record<string, unknown>);
  const preferred = entries.find(([key]) => key.startsWith('with_skill')) ?? entries[0];
  if (!preferred || !preferred[1] || typeof preferred[1] !== 'object') {
    return { passRateMean: null, timeMeanSeconds: null, tokensMean: null };
  }

  const selected = preferred[1] as {
    pass_rate?: { mean?: unknown };
    time_seconds?: { mean?: unknown };
    tokens?: { mean?: unknown };
  };

  const passRateMean = typeof selected.pass_rate?.mean === 'number' ? selected.pass_rate.mean : null;
  const timeMeanSeconds = typeof selected.time_seconds?.mean === 'number' ? selected.time_seconds.mean : null;
  const tokensMean = typeof selected.tokens?.mean === 'number' ? selected.tokens.mean : null;

  return { passRateMean, timeMeanSeconds, tokensMean };
}

function normalizeIterationSeries(
  workspaceId: StudioWorkspaceId,
  iterations: unknown[],
  fallbackVersion: string | null
): StudioIterationRow[] {
  return iterations.map((entry) => {
    const iter = entry as Record<string, unknown>;
    const primaryRunSummary = extractPrimaryRunSummary(iter.runSummary);
    return {
      iteration: typeof iter.iteration === 'number' ? iter.iteration : 0,
      timestamp: typeof iter.timestamp === 'string' && iter.timestamp.length > 0 ? iter.timestamp : null,
      version: typeof iter.skillVersion === 'string' ? iter.skillVersion : fallbackVersion,
      passRate: primaryRunSummary.passRateMean,
      origin: typeof iter.origin === 'string' ? iter.origin : workspaceId === 'v1' ? 'v1-live' : null,
      confidence: workspaceId === 'v2' ? extractConfidenceScore(iter.confidence) : null,
    };
  });
}

function normalizeTopAgents(workspaceId: StudioWorkspaceId, agents: unknown[]): StudioTopAgent[] {
  return agents
    .map((entry) => {
      const agent = entry as Record<string, unknown>;
      return {
        name: typeof agent.name === 'string' ? agent.name : 'unknown',
        tier: typeof agent.tier === 'string' ? agent.tier : 'unknown',
        evalCount: typeof agent.evalCount === 'number' ? agent.evalCount : 0,
        lastPassRate: typeof agent.lastPassRate === 'number' ? agent.lastPassRate : null,
        lastGrade: typeof agent.lastGrade === 'string' ? agent.lastGrade : null,
        lastOrigin: workspaceId === 'v2' && typeof agent.lastOrigin === 'string' ? agent.lastOrigin : null,
        lastConfidence: workspaceId === 'v2' && typeof agent.lastConfidence === 'number' ? agent.lastConfidence : null,
      };
    })
    .sort((left, right) => {
      const rateDelta = (right.lastPassRate ?? -1) - (left.lastPassRate ?? -1);
      if (rateDelta !== 0) return rateDelta;
      return right.evalCount - left.evalCount;
    })
    .slice(0, 5);
}

function createEmptyWorkspaceSummary(config: WorkspaceConfig, workspacePath: string): StudioWorkspaceSummary {
  return {
    id: config.id,
    label: config.label,
    status: 'missing',
    workspacePath,
    skillName: config.skillName,
    version: null,
    totalIterations: 0,
    totalEvals: 0,
    globalPassRate: 0,
    latestIteration: null,
    latestTimestamp: null,
    meanConfidence: null,
    originStats: config.id === 'v2' ? { imported: 0, native: 0 } : null,
    latestRunSummary: {
      passRateMean: null,
      timeMeanSeconds: null,
      tokensMean: null,
    },
    iterationSeries: [],
    topAgents: [],
    warnings: [],
  };
}

function normalizeWorkspaceDashboard(
  config: WorkspaceConfig,
  workspacePath: string,
  dashboardData: Record<string, unknown>
): StudioWorkspaceSummary {
  const iterations = Array.isArray(dashboardData.iterations) ? dashboardData.iterations : [];
  const latestIteration = iterations.length > 0 ? (iterations[iterations.length - 1] as Record<string, unknown>) : null;
  const latestRunSummary = latestIteration ? extractPrimaryRunSummary(latestIteration.runSummary) : {
    passRateMean: null,
    timeMeanSeconds: null,
    tokensMean: null,
  };

  const originStats = config.id === 'v2'
    ? {
        imported: typeof (dashboardData.originStats as Record<string, unknown> | undefined)?.imported === 'number'
          ? ((dashboardData.originStats as Record<string, number>).imported ?? 0)
          : 0,
        native: typeof (dashboardData.originStats as Record<string, unknown> | undefined)?.native === 'number'
          ? ((dashboardData.originStats as Record<string, number>).native ?? 0)
          : 0,
      }
    : null;

  return {
    id: config.id,
    label: config.label,
    status: 'ready',
    workspacePath,
    skillName: config.skillName,
    version: typeof dashboardData.currentVersion === 'string' ? dashboardData.currentVersion : null,
    totalIterations: typeof dashboardData.totalIterations === 'number' ? dashboardData.totalIterations : 0,
    totalEvals: typeof dashboardData.totalEvals === 'number' ? dashboardData.totalEvals : 0,
    globalPassRate: typeof dashboardData.globalPassRate === 'number' ? dashboardData.globalPassRate : 0,
    latestIteration: latestIteration && typeof latestIteration.iteration === 'number' ? latestIteration.iteration : null,
    latestTimestamp: latestIteration && typeof latestIteration.timestamp === 'string' ? latestIteration.timestamp : null,
    meanConfidence: config.id === 'v2' && typeof dashboardData.meanConfidence === 'number'
      ? dashboardData.meanConfidence
      : null,
    originStats,
    latestRunSummary,
    iterationSeries: normalizeIterationSeries(config.id, iterations, typeof dashboardData.currentVersion === 'string' ? dashboardData.currentVersion : null),
    topAgents: normalizeTopAgents(config.id, Array.isArray(dashboardData.agents) ? dashboardData.agents : []),
    warnings: [],
  };
}

function buildWorkspaceSummary(
  config: WorkspaceConfig,
  maisRoot: string,
  deps: ServiceDeps
): StudioWorkspaceSummary {
  const workspacePath = path.join(maisRoot, config.workspaceRelativePath);
  const parserPath = path.join(maisRoot, config.parserRelativePath);
  const emptySummary = createEmptyWorkspaceSummary(config, workspacePath);

  if (!deps.fsLike.existsSync(workspacePath)) {
    return {
      ...emptySummary,
      status: 'missing',
      warnings: [`${config.id} workspace missing at ${workspacePath}`],
    };
  }

  if (!deps.fsLike.existsSync(parserPath)) {
    return {
      ...emptySummary,
      status: 'error',
      warnings: [`${config.id} parser missing at ${parserPath}`],
    };
  }

  try {
    const parser = deps.parserLoader(parserPath);
    const dashboardData = parser.buildDashboardData(workspacePath);
    return normalizeWorkspaceDashboard(config, workspacePath, dashboardData);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      ...emptySummary,
      status: 'error',
      warnings: [`${config.id} parser failed: ${message}`],
    };
  }
}

function buildDeltaSummary(v1: StudioWorkspaceSummary, v2: StudioWorkspaceSummary): StudioDeltaSummary {
  if (v1.status !== 'ready' || v2.status !== 'ready') {
    return {
      globalPassRate: null,
      totalIterations: null,
      totalEvals: null,
    };
  }

  return {
    globalPassRate: roundNumber(v2.globalPassRate - v1.globalPassRate, 4),
    totalIterations: v2.totalIterations - v1.totalIterations,
    totalEvals: v2.totalEvals - v1.totalEvals,
  };
}

export function buildAgentStudioSummaryPayload(
  maisRoot: string,
  overrides: Partial<ServiceDeps> = {}
): AgentStudioSummaryPayload {
  const deps = getDeps(overrides);
  const v1 = buildWorkspaceSummary(WORKSPACE_CONFIGS[0], maisRoot, deps);
  const v2 = buildWorkspaceSummary(WORKSPACE_CONFIGS[1], maisRoot, deps);
  const warnings = [...v1.warnings, ...v2.warnings];

  return {
    generatedAt: deps.now(),
    refreshIntervalMs: REFRESH_INTERVAL_MS,
    workspaces: { v1, v2 },
    deltas: buildDeltaSummary(v1, v2),
    warnings,
  };
}
