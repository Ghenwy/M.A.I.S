/**
 * MAIS Audit - Audit Orchestrator
 *
 * Core orchestrator that coordinates all audit phases.
 * Hexagonal architecture - depends only on ports (interfaces).
 */

import type {
  AuditScope,
  AuditOptions,
  AuditResult,
  AuditProgress,
  HealthScore,
  Finding,
  GapAnalysis,
  TokenHealthResponse,
  CleanCodeHealthData,
  Violation,
  ScheduleConfig,
  AuditReport,
  QualityData,
  SecurityScanResult
} from './types';
import type { TokenPort, CleanCodePort, LLMPort, SchedulerPort, StoragePort, QualityPort, SecurityPort } from './ports';
import { resolveProjectRoot } from './resolveProjectRoot';

export type ProgressCallback = (progress: AuditProgress) => void;

export interface ScheduleConfigInput {
  enabled: boolean;
  interval: 'daily' | 'weekly' | 'monthly';
  time: string;
  scope: AuditScope;
  options: AuditOptions;
}

/**
 * AuditOrchestrator
 *
 * Coordinates audit phases:
 * 1. Token audit (via TokenPort)
 * 2. CleanCode analysis (via CleanCodePort)
 * 3. LLM analysis (optional, via LLMPort)
 * 4. Report generation (via StoragePort)
 */
export class AuditOrchestrator {
  private progressCallbacks: Set<ProgressCallback> = new Set();
  private currentRunId: string | null = null;

  constructor(
    private tokenPort: TokenPort,
    private cleanCodePort: CleanCodePort,
    private llmPort: LLMPort,
    private schedulerPort: SchedulerPort,
    private storagePort: StoragePort,
    private qualityPort?: QualityPort,
    private securityPort?: SecurityPort
  ) {}

  /**
   * Get current run ID (if audit is running)
   */
  getCurrentRunId(): string | null {
    return this.currentRunId;
  }

  /**
   * Subscribe to progress updates
   */
  onProgress(callback: ProgressCallback): () => void {
    this.progressCallbacks.add(callback);
    return () => {
      this.progressCallbacks.delete(callback);
    };
  }

  /**
   * Generate unique run ID
   */
  private generateRunId(): string {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const random = Math.random().toString(36).substring(2, 8);
    return `audit-${timestamp}-${random}`;
  }

  /**
   * Emit progress to all subscribers
   */
  private emitProgress(progress: AuditProgress): void {
    for (const callback of this.progressCallbacks) {
      callback(progress);
    }
  }

  /**
   * Run a full audit
   */
  async runAudit(scope: AuditScope, options: AuditOptions): Promise<AuditResult> {
    const runId = this.generateRunId();
    this.currentRunId = runId;
    const startTime = Date.now();

    // Emit initial progress
    this.emitProgress({
      runId,
      phase: 'init',
      progress: 0,
      message: 'Starting audit...',
      timestamp: new Date().toISOString()
    });

    const findings: Finding[] = [];
    let healthScore: HealthScore | undefined;
    let llmAnalysis: GapAnalysis | undefined;
    let reportPath: string | undefined;
    let llmError: string | undefined;

    try {
      // Phase 1: Fetch existing API data (parallel)
      this.emitProgress({
        runId,
        phase: 'token',
        progress: 10,
        message: 'Fetching token health...',
        timestamp: new Date().toISOString()
      });

      let tokenHealth: TokenHealthResponse | null = null;
      let cleanCodeHealth: CleanCodeHealthData | null = null;
      let violations: Violation[] = [];

      // Fetch Token and CleanCode data in parallel
      try {
        const results = await Promise.allSettled([
          this.tokenPort.getHealth().catch(e => {
            console.error('Token API failed:', e);
            return null;
          }),
          this.cleanCodePort.getHealth().catch(e => {
            console.error('CleanCode API failed:', e);
            return null;
          }),
          this.cleanCodePort.getViolations({}).catch(e => {
            console.error('Violations API failed:', e);
            return null;
          })
        ]);

        tokenHealth = results[0].status === 'fulfilled' ? results[0].value : null;
        cleanCodeHealth = results[1].status === 'fulfilled' ? results[1].value : null;
        const violationsResponse = results[2].status === 'fulfilled' ? results[2].value : null;

        if (violationsResponse && 'violations' in violationsResponse) {
          violations = violationsResponse.violations as Violation[];
        }
      } catch (error) {
        console.error('Failed to fetch API data:', error);
      }

      this.emitProgress({
        runId,
        phase: 'cleancode',
        progress: 40,
        message: 'Processing CleanCode violations...',
        findings: violations,
        timestamp: new Date().toISOString()
      });

      // Collect findings from violations
      for (const v of violations) {
        findings.push({
          id: v.id,
          category: v.category as Finding['category'],
          severity: v.severity as Finding['severity'],
          type: v.type,
          message: v.message,
          location: v.location,
          source: v.source,
          recommendation: v.recommendation
        });
      }

      // Phase: Quality metrics (real data from QualityPort)
      let qualityData: QualityData | null = null;
      if (this.qualityPort) {
        this.emitProgress({
          runId,
          phase: 'quality',
          progress: 45,
          message: 'Running quality analysis...',
          timestamp: new Date().toISOString()
        });

        const [coverageResult, pyramidResult, qualityFindings] = await Promise.allSettled([
          this.qualityPort.getCoverage(),
          this.qualityPort.getTestPyramid(),
          this.qualityPort.getFindings()
        ]);

        const cov = coverageResult.status === 'fulfilled' ? coverageResult.value : null;
        const pyr = pyramidResult.status === 'fulfilled' ? pyramidResult.value : null;

        if (cov && pyr) {
          qualityData = {
            coverage: cov,
            pyramid: pyr,
            testCount: pyr.unit + pyr.integration + pyr.e2e
          };
        }

        if (qualityFindings.status === 'fulfilled') {
          findings.push(...qualityFindings.value);
        }
      }

      // Phase: Security scan (real data from SecurityPort)
      let securityResult: SecurityScanResult | null = null;
      if (this.securityPort) {
        this.emitProgress({
          runId,
          phase: 'quality',
          progress: 55,
          message: 'Running security scan...',
          timestamp: new Date().toISOString()
        });

        securityResult = await this.securityPort.scan(scope).catch(() => null);
        if (securityResult) {
          findings.push(...securityResult.findings);
        }
      }

      // Calculate health score
      healthScore = this.calculateHealthScore(tokenHealth, cleanCodeHealth, qualityData, securityResult);

      this.emitProgress({
        runId,
        phase: 'quality',
        progress: 60,
        message: `Health score: ${healthScore.overall}`,
        timestamp: new Date().toISOString()
      });

      // Phase 2: LLM analysis (optional)
      if (options.llmAnalysis) {
        this.emitProgress({
          runId,
          phase: 'llm',
          progress: 70,
          message: 'Running LLM gap analysis...',
          timestamp: new Date().toISOString()
        });

        try {
          llmAnalysis = await this.llmPort.analyzeGaps({
            scope,
            findings,
            projectRoot: resolveProjectRoot(scope)
          });

          this.emitProgress({
            runId,
            phase: 'llm',
            progress: 75,
            message: `Found ${llmAnalysis.gaps.length} gaps`,
            timestamp: new Date().toISOString()
          });

          // Add gap findings
          for (const gap of llmAnalysis.gaps) {
            findings.push({
              id: gap.id,
              category: 'gap',
              severity: gap.severity as Finding['severity'],
              type: gap.type,
              message: gap.description,
              location: gap.location ? { file: gap.location } : undefined,
              source: 'llm-analysis',
              recommendation: gap.suggestedFix
            });
          }

          // Generate remediation suggestions if report is also requested
          if (options.generateReport) {
            this.emitProgress({
              runId,
              phase: 'llm',
              progress: 85,
              message: 'Generating remediation suggestions...',
              timestamp: new Date().toISOString()
            });

            try {
              const remediationRecommendations = await this.llmPort.generateRemediation({
                findings,
                gaps: llmAnalysis
              });

              // Merge remediation into llmAnalysis recommendations
              llmAnalysis.recommendations = [
                ...(llmAnalysis.recommendations || []),
                ...remediationRecommendations
              ];
            } catch (error) {
              console.error('Remediation generation failed:', error);
              // Continue without additional remediation
            }
          }
        } catch (error) {
          const llmErrorMessage = error instanceof Error
            ? error.message
            : String(error);
          llmError = llmErrorMessage;
          console.error('LLM analysis failed:', llmErrorMessage);

          this.emitProgress({
            runId,
            phase: 'llm',
            progress: 80,
            message: `LLM analysis failed: ${llmErrorMessage}`,
            timestamp: new Date().toISOString()
          });
          // Continue without LLM analysis -- error surfaced via progress and result
        }
      }

      // Phase 3: Generate report (optional)
      if (options.generateReport) {
        this.emitProgress({
          runId,
          phase: 'report',
          progress: 90,
          message: 'Generating report...',
          timestamp: new Date().toISOString()
        });

        const report = this.buildReport(runId, scope, options, healthScore, findings, llmAnalysis, qualityData, startTime);
        reportPath = await this.storagePort.saveReport(report);
      }

      // Complete
      const duration = Date.now() - startTime;
      this.emitProgress({
        runId,
        phase: 'complete',
        progress: 100,
        message: `Audit completed in ${duration}ms`,
        findings,
        timestamp: new Date().toISOString()
      });

      return {
        runId,
        timestamp: new Date().toISOString(),
        scope,
        options,
        duration,
        status: 'completed',
        progress: 100,
        healthScore,
        findings,
        llmAnalysis,
        reportPath,
        qualityData,
        error: llmError
          ? `LLM analysis failed: ${llmError}`
          : undefined
      };

    } catch (error) {
      const duration = Date.now() - startTime;
      this.emitProgress({
        runId,
        phase: 'error',
        progress: 100,
        message: `Audit failed: ${error instanceof Error ? error.message : String(error)}`,
        timestamp: new Date().toISOString()
      });

      return {
        runId,
        timestamp: new Date().toISOString(),
        scope,
        options,
        duration,
        status: 'failed',
        progress: 0,
        error: error instanceof Error ? error.message : String(error),
        findings
      };
    } finally {
      this.currentRunId = null;
    }
  }

  /**
   * Calculate unified health score from Token, CleanCode, Quality, and Security data.
   */
  private calculateHealthScore(
    tokenHealth: TokenHealthResponse | null,
    cleanCodeHealth: CleanCodeHealthData | null,
    qualityData: QualityData | null = null,
    securityResult: SecurityScanResult | null = null
  ): HealthScore {
    // Token score (0-100)
    const tokenScore = tokenHealth?.score ?? 0;

    // CleanCode score (1-100)
    const cleanCodeScore = cleanCodeHealth?.score ?? 1;

    // Quality dimension: real coverage average when available
    const qualityScore = qualityData
      ? Math.round((qualityData.coverage.lines + qualityData.coverage.branches) / 2)
      : (cleanCodeHealth?.dimensions?.enrichmentLevel ?? 1);

    // Security dimension: real security score when available
    const securityScore = securityResult?.score ?? 50;

    // Weighted average: Token 30%, CleanCode 40%, Quality 15%, Security 15%
    const overall = Math.round(
      tokenScore * 0.3
      + cleanCodeScore * 0.4
      + qualityScore * 0.15
      + securityScore * 0.15
    );

    // Calculate grade
    let grade: 'A' | 'B' | 'C' | 'D' | 'F';
    if (overall >= 90) grade = 'A';
    else if (overall >= 80) grade = 'B';
    else if (overall >= 70) grade = 'C';
    else if (overall >= 60) grade = 'D';
    else grade = 'F';

    return {
      overall,
      grade,
      dimensions: {
        tokens: tokenScore,
        cleanCode: cleanCodeScore,
        quality: qualityScore,
        security: securityScore
      }
    };
  }

  /**
   * Build audit report
   */
  private buildReport(
    runId: string,
    scope: AuditScope,
    options: AuditOptions,
    healthScore: HealthScore,
    findings: Finding[],
    llmAnalysis?: GapAnalysis,
    qualityData?: QualityData | null,
    startTime?: number
  ): AuditReport {
    const summary = {
      totalFindings: findings.length,
      bySeverity: {
        critical: findings.filter(f => f.severity === 'critical').length,
        high: findings.filter(f => f.severity === 'high').length,
        medium: findings.filter(f => f.severity === 'medium').length,
        low: findings.filter(f => f.severity === 'low').length
      },
      byCategory: {
        token: findings.filter(f => f.category === 'token').length,
        cleancode: findings.filter(f => f.category === 'cleancode').length,
        quality: findings.filter(f => f.category === 'quality').length,
        security: findings.filter(f => f.category === 'security').length,
        gap: findings.filter(f => f.category === 'gap').length,
        drift: findings.filter(f => f.category === 'drift').length
      }
    };

    const remediation = llmAnalysis?.recommendations ?? [];

    return {
      runId,
      timestamp: new Date().toISOString(),
      scope,
      options,
      duration: startTime != null ? Date.now() - startTime : 0,
      status: 'completed',
      progress: 100,
      healthScore,
      findings,
      llmAnalysis,
      qualityData: qualityData ?? null,
      summary,
      remediation,
      generatedAt: new Date().toISOString()
    };
  }

  /**
   * Load the most recent persisted audit report for initial display.
   */
  async loadLastReport(): Promise<AuditResult | null> {
    try {
      const reports = await this.storagePort.listReports(1);
      if (!reports || reports.length === 0) return null;

      const latestEntry = reports[0];
      // listReports returns { runId, timestamp, scope }
      const runId = latestEntry.runId;
      return await this.storagePort.loadReport(runId);
    } catch {
      return null;
    }
  }

  /**
   * Get scheduler status
   */
  async getSchedulerStatus(): Promise<{ enabled: boolean; mode: string; nextRun?: string; lastRun?: string }> {
    return this.schedulerPort.getStatus();
  }

  /**
   * Configure schedule
   */
  async configureSchedule(config: ScheduleConfigInput): Promise<void> {
    await this.schedulerPort.configure({
      enabled: config.enabled,
      interval: config.interval,
      time: config.time,
      scope: config.scope,
      options: config.options
    });

    await this.storagePort.saveScheduleConfig(config as ScheduleConfig);
  }

  /**
   * Trigger immediate run
   */
  async runNow(): Promise<string> {
    const result = await this.schedulerPort.runNow();
    return result.runId;
  }

  /**
   * Run a named quality tool via QualityPort.
   * Returns structured result with ok/output.
   */
  async runQualityTool(tool: string): Promise<{ ok: boolean; output: string }> {
    if (!this.qualityPort || !('runQualityTool' in this.qualityPort)) {
      return { ok: false, output: 'QualityPort not available or missing runQualityTool' };
    }
    return this.qualityPort.runQualityTool(tool);
  }
}
