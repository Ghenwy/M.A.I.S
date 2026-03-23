/**
 * MAIS Audit - Domain Types
 *
 * Type definitions for the autonomous LLM-driven audit system.
 * These types represent the actual API responses from existing endpoints.
 */

import { z } from 'zod';

// ============================================================================
// ZOD SCHEMAS (for LLM response validation)
// ============================================================================

/**
 * GapAnalysisSchema
 *
 * Required fields: gaps, recommendations, summary.
 * Optional: drifts (many LLM responses omit drift analysis).
 *
 * An empty LLM response {} will be rejected, forcing explicit
 * fallback handling in LLMAdapter.parseGapAnalysis().
 */
export const GapAnalysisSchema = z.object({
  gaps: z.array(z.object({
    id: z.string(),
    type: z.string(),
    severity: z.string(),
    description: z.string(),
    location: z.string().optional(),
    impact: z.string().optional().default(''),
    suggestedFix: z.string().optional()
  })),
  drifts: z.array(z.object({
    id: z.string(),
    type: z.string(),
    expected: z.string().optional().default(''),
    actual: z.string().optional().default(''),
    description: z.string().optional().default(''),
    severity: z.string()
  })).default([]),
  recommendations: z.array(z.object({
    priority: z.number().optional().default(1),
    action: z.string(),
    impact: z.string().optional().default(''),
    effort: z.enum(['low', 'medium', 'high']).optional().default('medium'),
    category: z.string().optional().default('quality')
  })),
  summary: z.string().min(1)
});

export const RecommendationSchema = z.object({
  priority: z.number().optional().default(1),
  action: z.string(),
  impact: z.string().optional().default(''),
  effort: z.enum(['low', 'medium', 'high']).optional().default('medium'),
  category: z.string().optional().default('quality')
});

// ============================================================================
// QUALITY & SECURITY TYPES
// ============================================================================

export interface QualityData {
  coverage: {
    lines: number;
    functions: number;
    branches: number;
    statements: number;
  };
  pyramid: {
    unit: number;
    integration: number;
    e2e: number;
  };
  testCount: number;
}

export interface SecurityScanResult {
  score: number;
  findings: Finding[];
  depVulnerabilities: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
  secretsDetected: number;
  owaspPatterns: string[];
}

// ============================================================================
// SCOPE & CONFIGURATION
// ============================================================================

export type AuditScopeType = 'webos' | 'mais' | 'full' | 'custom';

export interface AuditScope {
  type: AuditScopeType;
  paths: string[];
  excludePatterns?: string[];
}

export interface AuditOptions {
  deepAnalysis: boolean;      // Run skill-based code analysis
  llmAnalysis: boolean;       // Run LLM-driven gap detection
  generateReport: boolean;    // Generate persistent report
  format: 'json' | 'markdown' | 'html';
}

export interface ScheduleConfig {
  enabled: boolean;
  interval: 'daily' | 'weekly' | 'monthly';
  time: string;               // HH:MM format
  dayOfWeek?: number;         // 0-6 for weekly (0 = Sunday)
  scope: AuditScope;
  options: AuditOptions;
}

// ============================================================================
// HEALTH & METRICS
// ============================================================================

export interface HealthScore {
  overall: number;            // 0-100
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  dimensions: {
    tokens: number;           // Token hygiene score
    cleanCode: number;        // CleanCode compliance
    quality: number;          // Quality metrics
    security: number;         // Security posture
  };
}

export interface MetricSnapshot {
  timestamp: string;
  category: 'token' | 'cleancode' | 'quality' | 'security';
  name: string;
  value: number;
  unit: string;
  status: 'ok' | 'warning' | 'critical';
}

// ============================================================================
// FINDINGS & VIOLATIONS
// ============================================================================

export type FindingSeverity = 'critical' | 'high' | 'medium' | 'low';
export type FindingCategory = 'token' | 'cleancode' | 'quality' | 'security' | 'gap' | 'drift';

export interface Finding {
  id: string;
  category: FindingCategory;
  severity: FindingSeverity;
  type: string;
  message: string;
  location?: {
    file: string;
    line?: number;
    column?: number;
  };
  source: string;             // Which tool/script found this
  recommendation?: string;
  autoFixable?: boolean;
}

// ============================================================================
// LLM ANALYSIS
// ============================================================================

export interface GapAnalysis {
  gaps: Gap[];
  drifts: Drift[];
  recommendations: Recommendation[];
  summary: string;
}

export interface Gap {
  id: string;
  type: 'missing_feature' | 'missing_test' | 'missing_doc' | 'missing_error_handling' | 'architectural_gap';
  severity: FindingSeverity;
  description: string;
  location?: string;
  impact: string;
  suggestedFix?: string;
}

export interface Drift {
  id: string;
  type: 'config_drift' | 'schema_drift' | 'api_drift' | 'dependency_drift';
  expected: string;
  actual: string;
  description: string;
  severity: FindingSeverity;
}

export interface Recommendation {
  priority: number;
  action: string;
  impact: string;
  effort: 'low' | 'medium' | 'high';
  category: FindingCategory;
}

// ============================================================================
// REPORTS
// ============================================================================

export interface AuditResult {
  runId: string;
  timestamp: string;
  scope: AuditScope;
  options: AuditOptions;
  duration: number;           // milliseconds
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
  progress: number;           // 0-100
  healthScore?: HealthScore;
  findings: Finding[];
  llmAnalysis?: GapAnalysis;
  reportPath?: string;
  error?: string;
  qualityData?: QualityData | null;
}

export interface AuditReport extends AuditResult {
  summary: {
    totalFindings: number;
    bySeverity: Record<FindingSeverity, number>;
    byCategory: Record<FindingCategory, number>;
  };
  remediation: Recommendation[];
  generatedAt: string;
}

// ============================================================================
// PROGRESS & WEBSOCKET
// ============================================================================

export interface AuditProgress {
  runId: string;
  phase: 'init' | 'token' | 'cleancode' | 'quality' | 'llm' | 'report' | 'complete' | 'error';
  progress: number;           // 0-100
  message: string;
  findings?: Finding[];
  timestamp: string;
}

export interface WSMessage {
  type: 'subscribe' | 'unsubscribe' | 'progress' | 'complete' | 'error' | 'ping' | 'pong';
  runId?: string;
  data?: AuditProgress | AuditResult | { error: string };
}

// ============================================================================
// API RESPONSES (from existing endpoints - ACTUAL formats)
// ============================================================================

/**
 * Token Audit Status Response
 * Endpoint: GET /api/token/audit-status
 * Returns scheduler status, NOT token health metrics
 */
export interface TokenAuditStatusResponse {
  ok: boolean;
  data: {
    scheduler_enabled: boolean;
    next_run: string | null;
    last_run: string | null;
    last_score: number | null;
    last_grade: string | null;
    mode: 'active' | 'disabled' | 'stub_compat';
  };
}

/**
 * Token File Ages Response
 * Endpoint: GET /api/token/file-ages
 */
export interface TokenFileAgesResponse {
  ok: boolean;
  data: {
    categories: Record<string, { count: number; risk: string }>;
  };
}

/**
 * Token Usage Trends Response
 * Endpoint: GET /api/token/usage-trends
 */
export interface TokenUsageTrendsResponse {
  ok: boolean;
  data: {
    data: Array<{ date: string; tokens: number; files_count?: number }>;
    summary?: {
      avg_tokens: number;
      peak_tokens: number;
      trend: 'up' | 'down' | 'stable';
    };
  };
}

/**
 * CleanCode Health Response (full API response)
 * Endpoint: GET /api/cleancode/health
 */
export interface CleanCodeHealthResponse {
  ok: boolean;
  data: {
    score: number;
    grade: string;
    dimensions: {
      profileCoverage: number;
      enrichmentLevel: number;
      violationRate: number;
      agentCompliance: number;
    };
    profileCount: number;
    enrichedCount: number;
    violationsCount: number;
    generated: string;
  };
}

/**
 * CleanCode Health Data (inner data object)
 * Use this when working with health data directly (adapters return this)
 */
export type CleanCodeHealthData = CleanCodeHealthResponse['data'];

/**
 * Violation from CleanCode API
 * Extends Finding with additional metadata
 */
export interface Violation extends Omit<Finding, 'location'> {
  id: string;
  ruleId?: string;
  profile?: string;
  category: FindingCategory;
  severity: FindingSeverity;
  type: string;
  message: string;
  file?: string;
  line?: number;
  column?: number;
  location?: Finding['location'];
  source: string;
  recommendation?: string;
}

/**
 * CleanCode Violations Response
 * Endpoint: GET /api/cleancode/violations
 */
export interface ViolationsResponse {
  ok: boolean;
  data: {
    violations: Array<{
      id: string;
      ruleId?: string;
      profile?: string;
      category: string;
      severity: string;
      type: string;
      message: string;
      file?: string;
      line?: number;
      column?: number;
      source: string;
      recommendation?: string;
    }>;
    summary: {
      total: number;
      by_severity?: Record<string, number>;
      by_category?: Record<string, number>;
    };
  };
}

/**
 * CleanCode Profiles Response
 * Endpoint: GET /api/cleancode/profiles
 */
export interface CleanCodeProfilesResponse {
  ok: boolean;
  data: Array<{
    id: string;
    name?: string;
    stack: string;
    version?: string;
    completeness_score?: number;
  }>;
}

/**
 * CleanCode Trend Response
 * Endpoint: GET /api/cleancode/trend
 */
export interface CleanCodeTrendResponse {
  ok: boolean;
  data: {
    available: boolean;
    points?: Array<{ date: string; score: number; grade: string }>;
  };
}

/**
 * Scheduler Status Response (for audit scheduler)
 * Endpoint: GET /api/audit/scheduler/status (when implemented)
 */
export interface SchedulerStatusResponse {
  enabled: boolean;
  mode: 'active' | 'disabled' | 'stub_compat';
  nextRun?: string;
  lastRun?: string;
  interval?: 'daily' | 'weekly' | 'monthly';
  scope?: AuditScope;
}

/**
 * Legacy compatibility types (for TokenHealthResponse pattern)
 * These are calculated/aggregated from multiple API calls
 */
export interface TokenHealthCalculated {
  score: number;
  grade: string;
  cascade: {
    totalTokens: number;
    filesCount: number;
  };
  memory: {
    totalSize: number;
    totalTokens: number;
  };
  sessions: {
    totalCount: number;
    byAge: Record<string, number>;
  };
}

/**
 * Alias for backwards compatibility
 */
export type TokenHealthResponse = TokenHealthCalculated;
