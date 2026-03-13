export type StudioWorkspaceId = 'v1' | 'v2';
export type StudioWorkspaceStatus = 'ready' | 'missing' | 'error';

export interface StudioOriginStats {
  imported: number;
  native: number;
}

export interface StudioRunSummary {
  passRateMean: number | null;
  timeMeanSeconds: number | null;
  tokensMean: number | null;
}

export interface StudioIterationRow {
  iteration: number;
  timestamp: string | null;
  version: string | null;
  passRate: number | null;
  origin: string | null;
  confidence: number | null;
}

export interface StudioTopAgent {
  name: string;
  tier: string;
  evalCount: number;
  lastPassRate: number | null;
  lastGrade: string | null;
  lastOrigin: string | null;
  lastConfidence: number | null;
}

export interface StudioWorkspaceSummary {
  id: StudioWorkspaceId;
  label: string;
  status: StudioWorkspaceStatus;
  workspacePath: string;
  skillName: string;
  version: string | null;
  totalIterations: number;
  totalEvals: number;
  globalPassRate: number;
  latestIteration: number | null;
  latestTimestamp: string | null;
  meanConfidence: number | null;
  originStats: StudioOriginStats | null;
  latestRunSummary: StudioRunSummary;
  iterationSeries: StudioIterationRow[];
  topAgents: StudioTopAgent[];
  warnings: string[];
}

export interface StudioDeltaSummary {
  globalPassRate: number | null;
  totalIterations: number | null;
  totalEvals: number | null;
}

export interface AgentStudioSummaryPayload {
  generatedAt: string;
  refreshIntervalMs: number;
  workspaces: {
    v1: StudioWorkspaceSummary;
    v2: StudioWorkspaceSummary;
  };
  deltas: StudioDeltaSummary;
  warnings: string[];
}
