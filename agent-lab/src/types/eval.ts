/** Agent score dimensions */
export interface AgentScore {
  agent: string;
  tier: string;
  sc: number;
  cq: number;
  td: number;
  total: number;
  grade: string;
  classification: string;
}

/** Full benchmark result from eval-benchmark.json */
export interface EvalBenchmarkResult {
  generated: string;
  iteration: number;
  agents: AgentScore[];
  regression: {
    regressions: Array<{ agent: string; current: number; baseline: number; delta: number }>;
    improvements: Array<{ agent: string; current: number; baseline: number; delta: number }>;
  };
  byTier: Record<string, { count: number; avg: number }>;
  byDomain: Record<string, { count: number; avg: number }>;
}

/** Status for a single iteration */
export interface IterStatus {
  iteration: number;
  status: 'pending' | 'running' | 'done' | 'error';
  progress: number;
  message?: string;
}

/** Full eval status across iterations */
export interface EvalStatus {
  running: boolean;
  iterations: IterStatus[];
  currentAgent?: string;
}

/** RSI gap analysis for a dimension */
export interface RsiGapAnalysis {
  dimension: string;
  actual: number;
  target: number;
  delta: number;
  severity: 'HIGH' | 'MEDIUM' | 'LOW';
}

/** RSI patch record */
export interface RsiPatch {
  agent: string;
  path: string;
  dryRun: boolean;
  patchSize: number;
  applied: boolean;
  timestamp: string;
}

/** RSI cycle result */
export interface RsiCycleResult {
  generated: string;
  iteration: number;
  duration_ms: number;
  agents_diagnosed: number;
  agents_patched: number;
  improved: number;
  regressed: number;
  stable: number;
}

/** RSI history entry */
export interface RsiHistoryEntry {
  agent: string;
  timestamp: string;
  status: 'IMPROVED' | 'STABLE' | 'REVERT' | 'SKIP';
  delta: number;
  grade: string;
  utility: number;
  reward: number;
  uses: number;
}

/** Server-sent event */
export type SseEvent =
  | { type: 'connected'; data?: unknown; timestamp: string }
  | { type: 'progress'; data: unknown; timestamp: string }
  | { type: 'result'; data: unknown; timestamp: string }
  | { type: 'error'; data: unknown; timestamp: string }
  | { type: 'done'; data: unknown; timestamp: string }
  | { type: 'iter:start'; data: { iteration: number }; timestamp: string }
  | { type: 'iter:done'; data: { iteration: number; status: 'done' | 'error' }; timestamp: string }
  | { type: 'pipeline:start'; data: { agent: string }; timestamp: string }
  | { type: 'pipeline:step'; data: { step: number; name: string; loop: number }; timestamp: string }
  | { type: 'pipeline:analyze'; data: { agent: string; result: unknown }; timestamp: string }
  | { type: 'pipeline:diagnose'; data: { agent: string; diagnosis: unknown }; timestamp: string }
  | { type: 'pipeline:reeval'; data: { agent: string; result: unknown }; timestamp: string }
  | { type: 'pipeline:gate'; data: { agent: string; scoreBefore: number; scoreAfter: number; delta: number; newAnti: number; passed: boolean; loop: number }; timestamp: string }
  | { type: 'pipeline:done'; data: { agent: string; baselineScore: number | null; finalScore: number; delta: number; loops: number; status: 'IMPROVED' | 'NO_IMPROVEMENT'; reason?: string }; timestamp: string }
  | { type: 'task:start'; data: { agent: string }; timestamp: string }
  | { type: 'task:done'; data: { agent: string; task_score: number }; timestamp: string };

// UC-10: Historical trend types

/** One data-point in an agent's history (per eval session). */
export interface AgentHistoryPoint {
  ts: string;
  sc: number;
  cq: number;
  td: number;
  total: number;
}

/** Map of dimension -> boolean (true = 3+ sessions of sustained improvement). */
export type ImprovementMap = Record<'sc' | 'cq' | 'td' | 'total', boolean>;

/** Response from /api/rsi/history/trends */
export interface TrendsResponse {
  sessions: number;
  agents: Record<string, AgentHistoryPoint[]>;
  improvements: Record<string, ImprovementMap>;
}

/** Diagnose gap entry from rsi-diagnosis-ai.json */
export interface DiagnoseGap {
  field: string;
  issue: string;
  recommendation: string;
  priority: 'IMMEDIATE' | 'QUEUE' | 'LOW';
}

/** Diagnose entry per agent */
export interface DiagnoseEntry {
  agent: string;
  score: number;
  grade?: string;
  gaps: DiagnoseGap[];
}

/** Full diagnosis result from rsi-diagnosis-ai.json */
export interface DiagnoseResult {
  generated?: string;
  agents?: DiagnoseEntry[];
}

/** Generic API response wrapper */
export interface ApiResponse<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

/** Scenario evaluation result */
export interface ScenarioResult {
  scenario_id: string;
  scenario_name: string;
  agent: string;
  expected_matched: string;
  anti_matched: string;
  score: number;
  passed: boolean;
}

/** Task evidence for real pipeline */
export interface TaskEvidence {
  patterns_hit: string[];
  patterns_missed: string[];
  anti_found: string[];
  evidence: string;
  elapsed_ms: number;
}

/** Agent task score from real pipeline */
export interface AgentTaskScore {
  agent: string;
  tier: string;
  /** Static score from eval-benchmark.json; null when it was never measured. */
  doc_score: number | null;
  /** null when the harness failed and the agent never answered (mode DOC_ONLY). */
  task_score: number | null;
  combined: number | null;
  grade: string | null;
  mode: 'REAL' | 'DOC_ONLY';
  /** Why the task did not run (only on DOC_ONLY rows). */
  harness_error?: string;
  /** Cost of the run as reported by the claude CLI; null when it reported none. */
  cost_usd?: number | null;
  /** Turns the run took, as reported by the claude CLI. */
  num_turns?: number | null;
  /** Scenario this row measured. */
  scenario_id?: string;
  /** Split of the scenario: a patch is proposed with "propose" and accepted with "holdout". */
  role?: 'propose' | 'holdout';
  /** "checks": executable checks on what the agent left behind; "patterns": words in its answer. */
  scoring?: 'checks' | 'patterns';
  /** One task score per sample; task_score is their mean. Empty when the row did not run. */
  sample_scores?: number[];
  /** Highest minus lowest sample score; null when the row did not run. */
  task_score_spread?: number | null;
  /** Samples that passed each check of the scenario; absent in reports written before it existed. */
  check_passes?: Array<{ id: string; weight: number; passed: number }>;
  /** Start of each sample's final message, in sample order; absent in older reports and in rows that did not run. */
  agent_reports?: string[];
  task_evidence: TaskEvidence;
}

/** Real benchmark result */
export interface RealBenchmarkResult {
  generated: string;
  /** REAL only when every row ran for real; MIXED when some did not. */
  mode: 'REAL' | 'DOC_ONLY' | 'MIXED';
  /** Sum of the reported run costs; null when no run reported one. */
  total_cost_usd?: number | null;
  /** Runs asked for per scenario. */
  samples_per_scenario?: number;
  agents: AgentTaskScore[];
}

/** One pipeline run entry (from rsi-history.json, written by POST /api/pipeline/run) */
export interface PipelineRunEntry {
  timestamp: string;
  agent: string;
  loop: number;
  baselineScore: number;
  finalScore: number;
  delta: number;
  status: 'IMPROVED' | 'NO_IMPROVEMENT';
  task_evidence?: TaskEvidence | null;
}

/** Response from GET /api/pipeline/history */
export interface PipelineHistoryResponse {
  entries: PipelineRunEntry[];
}
