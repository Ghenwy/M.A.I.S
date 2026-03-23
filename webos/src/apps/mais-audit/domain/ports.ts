/**
 * MAIS Audit - Port Interfaces (Hexagonal Architecture)
 *
 * Define ports (interfaces) for external dependencies.
 * Adapters will implement these interfaces.
 */

import type {
  AuditScope,
  AuditOptions,
  AuditProgress,
  AuditReport,
  ScheduleConfig,
  Finding,
  GapAnalysis,
  Recommendation,
  TokenHealthCalculated,
  CleanCodeHealthResponse,
  ViolationsResponse,
  CleanCodeProfilesResponse,
  CleanCodeTrendResponse,
  SchedulerStatusResponse,
  WSMessage,
  QualityData,
  SecurityScanResult
} from './types';

// ============================================================================
// TOKEN PORT (wraps /api/token/*)
// ============================================================================

export interface TokenPort {
  /**
   * Get token health status (calculated from multiple endpoints)
   * Aggregates data from:
   * - /api/token/audit-status (scheduler info)
   * - /api/token/file-ages (file age distribution)
   * - /api/token/usage-trends (usage patterns)
   */
  getHealth(): Promise<TokenHealthCalculated>;

  /**
   * Get file age analysis
   * Calls: GET /api/token/file-ages
   */
  getFileAges(): Promise<{ categories: Record<string, { count: number; risk: string }> }>;

  /**
   * Get usage trends
   * Calls: GET /api/token/usage-trends
   */
  getUsageTrends(period: '7d' | '30d' | '90d'): Promise<{
    data: Array<{ date: string; tokens: number }>;
    summary?: { avg_tokens: number; peak_tokens: number; trend: 'up' | 'down' | 'stable' };
  }>;

  /**
   * Trigger token audit snapshot
   * Calls: POST /api/token/snapshot
   */
  createSnapshot(): Promise<{ ok: boolean; path: string }>;
}

// ============================================================================
// CLEANCODE PORT (wraps /api/cleancode/*)
// ============================================================================

export interface CleanCodePort {
  /**
   * Get CleanCode health score
   * Calls: GET /api/cleancode/health
   */
  getHealth(): Promise<CleanCodeHealthResponse['data']>;

  /**
   * Get violations list
   * Calls: GET /api/cleancode/violations
   */
  getViolations(filters?: {
    severity?: string;
    profile?: string;
    page?: number;
    pageSize?: number;
  }): Promise<ViolationsResponse['data']>;

  /**
   * Get available profiles
   * Calls: GET /api/cleancode/profiles
   */
  getProfiles(): Promise<CleanCodeProfilesResponse['data']>;

  /**
   * Get trend data
   * Calls: GET /api/cleancode/trend
   */
  getTrend(period: '7d' | '30d'): Promise<CleanCodeTrendResponse['data']>;
}

// ============================================================================
// LLM PORT (Claude via SSE - MaiStack pattern)
// ============================================================================

export interface LLMPort {
  /**
   * Analyze codebase for gaps using Claude
   * Uses: POST /api/shell/stream with claude CLI
   */
  analyzeGaps(request: {
    scope: AuditScope;
    findings: Finding[];
    projectRoot: string;
  }): Promise<GapAnalysis>;

  /**
   * Generate remediation suggestions
   * Uses: POST /api/shell/stream with claude CLI
   */
  generateRemediation(request: {
    findings: Finding[];
    gaps: GapAnalysis;
  }): Promise<Recommendation[]>;
}

// ============================================================================
// SCHEDULER PORT (wraps audit scheduler)
// ============================================================================

export interface SchedulerPort {
  /**
   * Get scheduler status
   * Calls: GET /api/audit/scheduler/status (falls back to /api/token/audit-status)
   */
  getStatus(): Promise<SchedulerStatusResponse>;

  /**
   * Configure scheduler
   * Calls: PATCH /api/audit/scheduler/config
   */
  configure(config: {
    enabled: boolean;
    interval: 'daily' | 'weekly' | 'monthly';
    time: string;
    scope: AuditScope;
    options?: AuditOptions;
  }): Promise<{ ok: boolean }>;

  /**
   * Trigger immediate run
   */
  runNow(): Promise<{ runId: string }>;
}

// ============================================================================
// STORAGE PORT (VFS persistence)
// ============================================================================

export interface StoragePort {
  /**
   * Save audit report
   */
  saveReport(report: AuditReport): Promise<string>;

  /**
   * Load audit report by runId
   */
  loadReport(runId: string): Promise<AuditReport | null>;

  /**
   * List audit reports
   */
  listReports(limit?: number): Promise<Array<{ runId: string; timestamp: string; scope: string }>>;

  /**
   * Save schedule config
   */
  saveScheduleConfig(config: ScheduleConfig): Promise<void>;

  /**
   * Load schedule config
   */
  loadScheduleConfig(): Promise<ScheduleConfig | null>;
}

// ============================================================================
// WEBSOCKET PORT (real-time updates)
// ============================================================================

export interface WebSocketPort {
  /**
   * Connect to audit WebSocket
   */
  connect(): Promise<void>;

  /**
   * Disconnect from WebSocket
   */
  disconnect(): void;

  /**
   * Subscribe to audit progress
   */
  subscribe(runId: string, callback: (progress: AuditProgress) => void): () => void;

  /**
   * Send message to WebSocket
   */
  send(message: WSMessage): void;

  /**
   * Check connection status
   */
  isConnected(): boolean;
}

// ============================================================================
// SKILL PORT (invoke MAIS+ skills)
// ============================================================================

export interface SkillPort {
  /**
   * Invoke a skill tool
   * Skills: mais-quality-tools, mais-code-analysis, mais-cleancode-enforcement
   */
  invoke(skill: string, tool: string, params: Record<string, unknown>): Promise<unknown>;
}

// ============================================================================
// QUALITY PORT (runs real test tools to gather coverage/pyramid data)
// ============================================================================

export interface QualityPort {
  /**
   * Get coverage metrics via vitest --coverage
   * Calls: POST /api/shell/exec with npx vitest
   */
  getCoverage(): Promise<QualityData['coverage']>;

  /**
   * Get test pyramid counts by classifying test files
   * Calls: POST /api/shell/exec with find
   */
  getTestPyramid(): Promise<QualityData['pyramid']>;

  /**
   * Derive quality findings from coverage data
   */
  getFindings(): Promise<Finding[]>;

  /**
   * Run a quality tool by name (e.g. flaky-detection, mutation-testing)
   * Routes to real shell commands via /api/shell/exec
   */
  runQualityTool(tool: string): Promise<{ ok: boolean; output: string }>;
}

// ============================================================================
// SECURITY PORT (grep-based OWASP/secrets checks + npm audit)
// ============================================================================

export interface SecurityPort {
  /**
   * Run security scans on the given scope
   * Uses: POST /api/shell/exec for grep and npm audit
   */
  scan(scope: AuditScope): Promise<SecurityScanResult>;
}
