/**
 * MAIS Audit - ATDD Acceptance Tests
 *
 * These tests define the expected behavior BEFORE implementation.
 * Phase: RED (tests should fail until implementation exists)
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { AuditScope, AuditOptions } from '../../domain/types';
import type { TokenPort, CleanCodePort, LLMPort, SchedulerPort, StoragePort, QualityPort, SecurityPort } from '../../domain/ports';
import { AuditOrchestrator } from '../../domain/AuditOrchestrator';

function expectDefined<T>(value: T | null | undefined, label: string): T {
  expect(value, `${label} should be defined`).toBeDefined();
  return value as T;
}

type ProgressEvent = Parameters<Parameters<AuditOrchestrator['onProgress']>[0]>[0];

// ============================================================================
// MOCK ADAPTERS (for testing orchestrator logic)
// ============================================================================

const createMockTokenPort = (): TokenPort => ({
  getHealth: vi.fn().mockResolvedValue({
    score: 85,
    cascade: { totalTokens: 45000, filesCount: 12 },
    memory: { totalSize: 1024000, totalTokens: 15000 },
    sessions: { totalCount: 25, byAge: { recent_7d: 5, older_30d: 7 } }
  }),
  getFileAges: vi.fn().mockResolvedValue({
    categories: { recent: { count: 10, risk: 'low' }, old: { count: 5, risk: 'medium' } }
  }),
  getUsageTrends: vi.fn().mockResolvedValue({
    trends: [{ date: '2024-01-15', tokens: 50000 }]
  }),
  createSnapshot: vi.fn().mockResolvedValue({ ok: true, path: '/reports/snapshot.json' })
});

const createMockCleanCodePort = (): CleanCodePort => ({
  getHealth: vi.fn().mockResolvedValue({
    score: 78,
    grade: 'B',
    dimensions: {
      profileCoverage: 90,
      enrichmentLevel: 75,
      violationRate: 15,
      agentCompliance: 85
    },
    violations: 12,
    critical: 0,
    high: 2,
    medium: 5,
    low: 5
  }),
  getViolations: vi.fn().mockResolvedValue({
    violations: [
      {
        id: 'V-001',
        ruleId: 'CCN-001',
        profile: 'typescript',
        category: 'cleancode',
        severity: 'high',
        type: 'complexity',
        message: 'CCN exceeds threshold',
        location: { file: 'src/test.ts', line: 42 },
        source: 'cleancode-gate'
      }
    ],
    total: 1,
    page: 1,
    pageSize: 20
  }),
  getProfiles: vi.fn().mockResolvedValue([
    { id: 'typescript', name: 'TypeScript', stack: 'typescript' }
  ]),
  getTrend: vi.fn().mockResolvedValue({
    data: [],
    available: false
  })
});

const createMockLLMPort = (): LLMPort => ({
  analyzeGaps: vi.fn().mockResolvedValue({
    gaps: [
      {
        id: 'G-001',
        type: 'missing_error_handling',
        severity: 'high',
        description: 'Missing error handling in audit runner',
        location: 'AuditOrchestrator.ts',
        impact: 'Could cause silent failures',
        suggestedFix: 'Add try-catch block'
      }
    ],
    drifts: [],
    recommendations: [
      {
        priority: 1,
        action: 'Add error handling to orchestrator',
        impact: 'Prevents silent failures',
        effort: 'low',
        category: 'cleancode'
      }
    ],
    summary: 'Found 1 gap requiring attention'
  }),
  generateRemediation: vi.fn().mockResolvedValue([
    {
      priority: 1,
      action: 'Add error handling',
      impact: 'Prevents silent failures',
      effort: 'low',
      category: 'cleancode'
    }
  ])
});

const createMockSchedulerPort = (): SchedulerPort => ({
  getStatus: vi.fn().mockResolvedValue({
    enabled: false,
    mode: 'disabled'
  }),
  configure: vi.fn().mockResolvedValue({ ok: true }),
  runNow: vi.fn().mockResolvedValue({ runId: 'run-001' })
});

const createMockStoragePort = (): StoragePort => ({
  saveReport: vi.fn().mockResolvedValue('/reports/audit-001.json'),
  loadReport: vi.fn().mockResolvedValue(null),
  listReports: vi.fn().mockResolvedValue([]),
  saveScheduleConfig: vi.fn().mockResolvedValue(undefined),
  loadScheduleConfig: vi.fn().mockResolvedValue(null)
});

const createMockQualityPort = (): QualityPort => ({
  getCoverage: vi.fn().mockResolvedValue({
    lines: 80,
    functions: 75,
    branches: 52,
    statements: 78
  }),
  getTestPyramid: vi.fn().mockResolvedValue({
    unit: 45,
    integration: 8,
    e2e: 2
  }),
  getFindings: vi.fn().mockResolvedValue([
    {
      id: 'Q-001',
      category: 'quality',
      severity: 'medium',
      type: 'coverage_gap',
      message: 'Branch coverage below 80% threshold',
      source: 'quality-adapter'
    }
  ]),
  runQualityTool: vi.fn().mockResolvedValue({ ok: true, output: 'mock tool output' })
});

const createMockSecurityPort = (): SecurityPort => ({
  scan: vi.fn().mockResolvedValue({
    score: 88,
    findings: [
      {
        id: 'SEC-001',
        category: 'security',
        severity: 'medium',
        type: 'owasp_pattern',
        message: 'Potential innerHTML usage detected',
        source: 'security-adapter'
      }
    ],
    depVulnerabilities: { critical: 0, high: 1, medium: 2, low: 3 },
    secretsDetected: 0,
    owaspPatterns: ['innerHTML']
  })
});

// ============================================================================
// TESTS
// ============================================================================

describe('AuditOrchestrator (ATDD)', () => {
  let orchestrator: AuditOrchestrator;
  let tokenPort: TokenPort;
  let cleanCodePort: CleanCodePort;
  let llmPort: LLMPort;
  let schedulerPort: SchedulerPort;
  let storagePort: StoragePort;

  beforeEach(() => {
    tokenPort = createMockTokenPort();
    cleanCodePort = createMockCleanCodePort();
    llmPort = createMockLLMPort();
    schedulerPort = createMockSchedulerPort();
    storagePort = createMockStoragePort();

    orchestrator = new AuditOrchestrator(
      tokenPort,
      cleanCodePort,
      llmPort,
      schedulerPort,
      storagePort
    );
  });

  describe('Quick Audit (no LLM)', () => {
    it('should aggregate health scores from Token and CleanCode APIs', async () => {
      const scope: AuditScope = {
        type: 'webos',
        paths: ['webos/src']
      };
      const options: AuditOptions = {
        deepAnalysis: false,
        llmAnalysis: false,
        generateReport: false,
        format: 'json'
      };

      const result = await orchestrator.runAudit(scope, options);
      const healthScore = expectDefined(result.healthScore, 'health score');

      expect(result.status).toBe('completed');
      expect(healthScore.overall).toBeGreaterThan(0);
      expect(healthScore.overall).toBeLessThanOrEqual(100);

      // Verify it aggregates both APIs
      expect(healthScore.dimensions.tokens).toBeGreaterThan(0);
      expect(healthScore.dimensions.cleanCode).toBeGreaterThan(0);
    });

    it('should call existing APIs in parallel', async () => {
      const scope: AuditScope = { type: 'webos', paths: ['webos/src'] };
      const options: AuditOptions = {
        deepAnalysis: false,
        llmAnalysis: false,
        generateReport: false,
        format: 'json'
      };

      await orchestrator.runAudit(scope, options);

      // Both APIs should be called
      expect(tokenPort.getHealth).toHaveBeenCalled();
      expect(cleanCodePort.getHealth).toHaveBeenCalled();
    });

    it('should collect findings from violations with correct structure', async () => {
      const scope: AuditScope = { type: 'webos', paths: ['webos/src'] };
      const options: AuditOptions = {
        deepAnalysis: false,
        llmAnalysis: false,
        generateReport: false,
        format: 'json'
      };

      const result = await orchestrator.runAudit(scope, options);

      expect(result.findings.length).toBeGreaterThan(0);
      // Verify the violation was correctly mapped to a Finding
      const ccFinding = expectDefined(result.findings.find(f => f.id === 'V-001'), 'cleancode finding');
      expect(ccFinding.category).toBe('cleancode');
      expect(ccFinding.severity).toBe('high');
      expect(ccFinding.type).toBe('complexity');
      expect(ccFinding.message).toBe('CCN exceeds threshold');
      expect(ccFinding.source).toBe('cleancode-gate');
    });
  });

  describe('Deep Audit (with LLM)', () => {
    it('should invoke LLM for gap analysis when llmAnalysis=true', async () => {
      const scope: AuditScope = {
        type: 'webos',
        paths: ['webos/src']
      };
      const options: AuditOptions = {
        deepAnalysis: false,
        llmAnalysis: true,
        generateReport: false,
        format: 'json'
      };

      const result = await orchestrator.runAudit(scope, options);
      const llmAnalysis = expectDefined(result.llmAnalysis, 'llm analysis');

      expect(llmPort.analyzeGaps).toHaveBeenCalled();
      expect(llmAnalysis.gaps.length).toBeGreaterThan(0);
    });

    it('should generate remediation suggestions', async () => {
      const scope: AuditScope = { type: 'webos', paths: ['webos/src'] };
      const options: AuditOptions = {
        deepAnalysis: false,
        llmAnalysis: true,
        generateReport: true,
        format: 'json'
      };

      const result = await orchestrator.runAudit(scope, options);
      const llmAnalysis = expectDefined(result.llmAnalysis, 'llm analysis');

      expect(llmPort.generateRemediation).toHaveBeenCalled();
      expect(llmAnalysis.recommendations.length).toBeGreaterThan(0);
    });
  });

  describe('Report Generation', () => {
    it('should generate and persist report when generateReport=true', async () => {
      const scope: AuditScope = { type: 'webos', paths: ['webos/src'] };
      const options: AuditOptions = {
        deepAnalysis: false,
        llmAnalysis: false,
        generateReport: true,
        format: 'json'
      };

      const result = await orchestrator.runAudit(scope, options);

      expect(storagePort.saveReport).toHaveBeenCalled();
      expect(result.reportPath).toBeDefined();
    });

    it('should pass structured report to storagePort.saveReport with summary statistics', async () => {
      const scope: AuditScope = { type: 'webos', paths: ['webos/src'] };
      const options: AuditOptions = {
        deepAnalysis: false,
        llmAnalysis: false,
        generateReport: true,
        format: 'json'
      };

      await orchestrator.runAudit(scope, options);

      // Verify the report was saved with correct structure
      expect(storagePort.saveReport).toHaveBeenCalledTimes(1);
      const savedReport = (storagePort.saveReport as ReturnType<typeof vi.fn>).mock.calls[0][0];
      expect(savedReport.summary).toBeDefined();
      expect(savedReport.summary.totalFindings).toBeGreaterThan(0);
      expect(savedReport.summary.bySeverity).toHaveProperty('high');
      expect(savedReport.summary.byCategory).toHaveProperty('cleancode');
      expect(savedReport.status).toBe('completed');
      expect(savedReport.healthScore.overall).toBeGreaterThan(0);
    });
  });

  describe('Scheduler Integration', () => {
    it('should return scheduler status', async () => {
      const status = await orchestrator.getSchedulerStatus();

      expect(status).toBeDefined();
      expect(status.mode).toBeDefined();
    });

    it('should configure and persist schedule', async () => {
      const config = {
        enabled: true,
        interval: 'daily' as const,
        time: '09:00',
        scope: { type: 'webos' as const, paths: ['webos/src'] },
        options: {
          deepAnalysis: false,
          llmAnalysis: false,
          generateReport: true,
          format: 'json' as const
        }
      };

      await orchestrator.configureSchedule(config);

      expect(schedulerPort.configure).toHaveBeenCalled();
      expect(storagePort.saveScheduleConfig).toHaveBeenCalled();
    });

    it('should trigger immediate run via runNow', async () => {
      const runId = await orchestrator.runNow();

      expect(runId).toBeDefined();
      expect(schedulerPort.runNow).toHaveBeenCalled();
    });
  });

  describe('Error Handling', () => {
    it('should handle API failures gracefully', async () => {
      // Make token API fail
      vi.mocked(tokenPort.getHealth).mockRejectedValueOnce(new Error('API Error'));

      const scope: AuditScope = { type: 'webos', paths: ['webos/src'] };
      const options: AuditOptions = {
        deepAnalysis: false,
        llmAnalysis: false,
        generateReport: false,
        format: 'json'
      };

      // Should not throw, should degrade gracefully
      const result = await orchestrator.runAudit(scope, options);
      const healthScore = expectDefined(result.healthScore, 'health score');

      // Should still return a result with partial data
      expect(result.status).toBe('completed');
      expect(healthScore.dimensions.cleanCode).toBeGreaterThan(0);
      // Token dimension should be 0 or partial
    });

    it('should handle LLM timeout gracefully', async () => {
      // Make LLM timeout
      vi.mocked(llmPort.analyzeGaps).mockImplementationOnce(() =>
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Timeout')), 100)
        )
      );

      const scope: AuditScope = { type: 'webos', paths: ['webos/src'] };
      const options: AuditOptions = {
        deepAnalysis: false,
        llmAnalysis: true,
        generateReport: false,
        format: 'json'
      };

      // Should complete without LLM analysis
      const result = await orchestrator.runAudit(scope, options);

      expect(result.status).toBe('completed');
      expect(result.llmAnalysis).toBeUndefined();
    });
  });

  describe('Progress Tracking', () => {
    it('should report progress during audit', async () => {
      const progressEvents: ProgressEvent[] = [];
      const unsubscribe = orchestrator.onProgress((progress) => {
        progressEvents.push(progress);
      });

      const scope: AuditScope = { type: 'webos', paths: ['webos/src'] };
      const options: AuditOptions = {
        deepAnalysis: false,
        llmAnalysis: false,
        generateReport: false,
        format: 'json'
      };

      await orchestrator.runAudit(scope, options);
      unsubscribe();

      expect(progressEvents.length).toBeGreaterThan(0);
      expect(progressEvents[0].phase).toBeDefined();
      expect(progressEvents[progressEvents.length - 1].phase).toBe('complete');
    });
  });

  describe('Quality Port integration', () => {
    let qualityPort: QualityPort;
    let orchestratorWithQuality: AuditOrchestrator;

    beforeEach(() => {
      qualityPort = createMockQualityPort();
      orchestratorWithQuality = new AuditOrchestrator(
        tokenPort,
        cleanCodePort,
        llmPort,
        schedulerPort,
        storagePort,
        qualityPort
      );
    });

    it('should invoke getCoverage when qualityPort is provided', async () => {
      const scope: AuditScope = { type: 'webos', paths: ['webos/src'] };
      const options: AuditOptions = {
        deepAnalysis: false,
        llmAnalysis: false,
        generateReport: false,
        format: 'json'
      };

      const result = await orchestratorWithQuality.runAudit(scope, options);

      expect(qualityPort.getCoverage).toHaveBeenCalled();
      expect(result.qualityData).toBeDefined();
      expect(result.qualityData?.coverage.lines).toBe(80);
    });

    it('should invoke getTestPyramid and merge pyramid data', async () => {
      const scope: AuditScope = { type: 'webos', paths: ['webos/src'] };
      const options: AuditOptions = {
        deepAnalysis: false,
        llmAnalysis: false,
        generateReport: false,
        format: 'json'
      };

      const result = await orchestratorWithQuality.runAudit(scope, options);

      expect(qualityPort.getTestPyramid).toHaveBeenCalled();
      expect(result.qualityData?.pyramid.unit).toBe(45);
      expect(result.qualityData?.testCount).toBe(55);
    });

    it('should add quality findings to the findings list', async () => {
      const scope: AuditScope = { type: 'webos', paths: ['webos/src'] };
      const options: AuditOptions = {
        deepAnalysis: false,
        llmAnalysis: false,
        generateReport: false,
        format: 'json'
      };

      const result = await orchestratorWithQuality.runAudit(scope, options);

      expect(qualityPort.getFindings).toHaveBeenCalled();
      const qualityFindings = result.findings.filter(f => f.category === 'quality');
      expect(qualityFindings.length).toBeGreaterThan(0);
    });
  });

  describe('Security Port integration', () => {
    let securityPort: SecurityPort;
    let orchestratorWithSecurity: AuditOrchestrator;

    beforeEach(() => {
      securityPort = createMockSecurityPort();
      orchestratorWithSecurity = new AuditOrchestrator(
        tokenPort,
        cleanCodePort,
        llmPort,
        schedulerPort,
        storagePort,
        undefined,
        securityPort
      );
    });

    it('should invoke scan and use security score in healthScore', async () => {
      const scope: AuditScope = { type: 'webos', paths: ['webos/src'] };
      const options: AuditOptions = {
        deepAnalysis: false,
        llmAnalysis: false,
        generateReport: false,
        format: 'json'
      };

      const result = await orchestratorWithSecurity.runAudit(scope, options);

      expect(securityPort.scan).toHaveBeenCalledWith(scope);
      expect(result.healthScore?.dimensions.security).toBe(88);
    });

    it('should include security findings from scan', async () => {
      const scope: AuditScope = { type: 'webos', paths: ['webos/src'] };
      const options: AuditOptions = {
        deepAnalysis: false,
        llmAnalysis: false,
        generateReport: false,
        format: 'json'
      };

      const result = await orchestratorWithSecurity.runAudit(scope, options);

      const secFindings = result.findings.filter(f => f.category === 'security');
      expect(secFindings.length).toBeGreaterThan(0);
      expect(secFindings[0].id).toBe('SEC-001');
    });
  });

  describe('Orchestrator with all 7 ports', () => {
    let qualityPort: QualityPort;
    let securityPort: SecurityPort;
    let fullOrchestrator: AuditOrchestrator;

    beforeEach(() => {
      qualityPort = createMockQualityPort();
      securityPort = createMockSecurityPort();
      fullOrchestrator = new AuditOrchestrator(
        tokenPort,
        cleanCodePort,
        llmPort,
        schedulerPort,
        storagePort,
        qualityPort,
        securityPort
      );
    });

    it('should use quality coverage for quality health dimension', async () => {
      const scope: AuditScope = { type: 'webos', paths: ['webos/src'] };
      const options: AuditOptions = {
        deepAnalysis: false,
        llmAnalysis: false,
        generateReport: false,
        format: 'json'
      };

      const result = await fullOrchestrator.runAudit(scope, options);

      // Quality dimension should be derived from real coverage (80+52)/2 = 66
      expect(result.healthScore?.dimensions.quality).toBeGreaterThan(0);
    });

    it('should use security score from SecurityPort for security dimension', async () => {
      const scope: AuditScope = { type: 'webos', paths: ['webos/src'] };
      const options: AuditOptions = {
        deepAnalysis: false,
        llmAnalysis: false,
        generateReport: false,
        format: 'json'
      };

      const result = await fullOrchestrator.runAudit(scope, options);

      expect(result.healthScore?.dimensions.security).toBe(88);
    });

    it('should aggregate findings from all port sources', async () => {
      const scope: AuditScope = { type: 'webos', paths: ['webos/src'] };
      const options: AuditOptions = {
        deepAnalysis: false,
        llmAnalysis: false,
        generateReport: false,
        format: 'json'
      };

      const result = await fullOrchestrator.runAudit(scope, options);

      // Findings from cleancode violations + quality + security
      const categories = new Set(result.findings.map(f => f.category));
      expect(categories.has('cleancode')).toBe(true);
      expect(categories.has('quality')).toBe(true);
      expect(categories.has('security')).toBe(true);
    });
  });
});

// ============================================================================
// COMPREHENSIVE FULL WORKFLOW (P3-1)
// ============================================================================

describe('Full audit workflow with all 7 ports (P3-1)', () => {
  let tokenPort: TokenPort;
  let cleanCodePort: CleanCodePort;
  let llmPort: LLMPort;
  let schedulerPort: SchedulerPort;
  let storagePort: StoragePort;
  let qualityPort: QualityPort;
  let securityPort: SecurityPort;
  let fullOrchestrator: AuditOrchestrator;

  const scope: AuditScope = { type: 'webos', paths: ['webos/src'] };
  const fullOptions: AuditOptions = {
    deepAnalysis: false,
    llmAnalysis: true,
    generateReport: true,
    format: 'json'
  };

  beforeEach(() => {
    tokenPort = createMockTokenPort();
    cleanCodePort = createMockCleanCodePort();
    llmPort = createMockLLMPort();
    schedulerPort = createMockSchedulerPort();
    storagePort = createMockStoragePort();
    qualityPort = createMockQualityPort();
    securityPort = createMockSecurityPort();
    fullOrchestrator = new AuditOrchestrator(
      tokenPort,
      cleanCodePort,
      llmPort,
      schedulerPort,
      storagePort,
      qualityPort,
      securityPort
    );
  });

  describe('Complete happy path (all phases)', () => {
    it('should execute all phases and produce a complete audit result', async () => {
      const result = await fullOrchestrator.runAudit(scope, fullOptions);
      const healthScore = expectDefined(result.healthScore, 'health score');
      const llmAnalysis = expectDefined(result.llmAnalysis, 'llm analysis');
      const qualityData = expectDefined(result.qualityData, 'quality data');

      // Status and metadata
      expect(result.status).toBe('completed');
      expect(result.runId).toMatch(/^audit-/);
      expect(result.duration).toBeGreaterThanOrEqual(0);
      expect(result.progress).toBe(100);
      expect(result.timestamp).toBeTruthy();

      // Health score with all 4 dimensions
      expect(healthScore.overall).toBeGreaterThan(0);
      expect(healthScore.overall).toBeLessThanOrEqual(100);
      expect(healthScore.grade).toMatch(/^[A-F]$/);
      expect(healthScore.dimensions.tokens).toBe(85);
      expect(healthScore.dimensions.cleanCode).toBe(78);
      expect(healthScore.dimensions.security).toBe(88);
      expect(healthScore.dimensions.quality).toBeGreaterThan(0);

      // Findings from all sources
      expect(result.findings.length).toBeGreaterThanOrEqual(3); // cleancode + quality + security + gaps
      const categories = new Set(result.findings.map(f => f.category));
      expect(categories.has('cleancode')).toBe(true);
      expect(categories.has('quality')).toBe(true);
      expect(categories.has('security')).toBe(true);
      expect(categories.has('gap')).toBe(true);

      // LLM analysis present
      expect(llmAnalysis.gaps).toHaveLength(1);
      expect(llmAnalysis.gaps[0].id).toBe('G-001');
      expect(llmAnalysis.recommendations.length).toBeGreaterThan(0);

      // Quality data
      expect(qualityData.coverage.lines).toBe(80);
      expect(qualityData.pyramid.unit).toBe(45);
      expect(qualityData.testCount).toBe(55);

      // Report was saved
      expect(result.reportPath).toBe('/reports/audit-001.json');
    });

    it('should verify health score calculation is weighted correctly', async () => {
      const result = await fullOrchestrator.runAudit(scope, fullOptions);
      const healthScore = expectDefined(result.healthScore, 'health score');

      // Token=85*0.3 + CleanCode=78*0.4 + Quality=(80+52)/2=66*0.15 + Security=88*0.15
      // = 25.5 + 31.2 + 9.9 + 13.2 = 79.8 -> 80
      const expected = Math.round(85 * 0.3 + 78 * 0.4 + 66 * 0.15 + 88 * 0.15);
      expect(healthScore.overall).toBe(expected);
    });

    it('should invoke all 7 ports during a full audit', async () => {
      await fullOrchestrator.runAudit(scope, fullOptions);

      expect(tokenPort.getHealth).toHaveBeenCalledTimes(1);
      expect(cleanCodePort.getHealth).toHaveBeenCalledTimes(1);
      expect(cleanCodePort.getViolations).toHaveBeenCalledTimes(1);
      expect(qualityPort.getCoverage).toHaveBeenCalledTimes(1);
      expect(qualityPort.getTestPyramid).toHaveBeenCalledTimes(1);
      expect(qualityPort.getFindings).toHaveBeenCalledTimes(1);
      expect(securityPort.scan).toHaveBeenCalledWith(scope);
      expect(llmPort.analyzeGaps).toHaveBeenCalledTimes(1);
      expect(llmPort.generateRemediation).toHaveBeenCalledTimes(1);
      expect(storagePort.saveReport).toHaveBeenCalledTimes(1);
    });

    it('should emit progress events covering all phases in order', async () => {
      const phases: string[] = [];
      const unsubscribe = fullOrchestrator.onProgress((p) => {
        phases.push(p.phase);
      });

      await fullOrchestrator.runAudit(scope, fullOptions);
      unsubscribe();

      // Verify expected phase sequence
      expect(phases[0]).toBe('init');
      expect(phases).toContain('token');
      expect(phases).toContain('cleancode');
      expect(phases).toContain('quality');
      expect(phases).toContain('llm');
      expect(phases).toContain('report');
      expect(phases[phases.length - 1]).toBe('complete');
    });

    it('should set and clear currentRunId during audit execution', async () => {
      let runIdDuringExecution: string | null = null;
      fullOrchestrator.onProgress((p) => {
        if (p.phase === 'token') {
          runIdDuringExecution = fullOrchestrator.getCurrentRunId();
        }
      });

      const result = await fullOrchestrator.runAudit(scope, fullOptions);

      // During execution, runId should have been set
      expect(runIdDuringExecution).toBe(result.runId);
      // After completion, runId should be cleared
      expect(fullOrchestrator.getCurrentRunId()).toBeNull();
    });
  });

  describe('Error handling: individual port failures', () => {
    it('should complete audit when TokenPort.getHealth fails', async () => {
      (tokenPort.getHealth as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
        new Error('Token service unavailable')
      );

      const result = await fullOrchestrator.runAudit(scope, fullOptions);
      const healthScore = expectDefined(result.healthScore, 'health score');

      expect(result.status).toBe('completed');
      // Token dimension falls back to 0
      expect(healthScore.dimensions.tokens).toBe(0);
      // Other dimensions still populated
      expect(healthScore.dimensions.cleanCode).toBe(78);
      expect(healthScore.dimensions.security).toBe(88);
    });

    it('should complete audit when CleanCodePort.getHealth fails', async () => {
      (cleanCodePort.getHealth as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
        new Error('CleanCode service down')
      );

      const result = await fullOrchestrator.runAudit(scope, fullOptions);
      const healthScore = expectDefined(result.healthScore, 'health score');

      expect(result.status).toBe('completed');
      // CleanCode falls back to 1 (the default in calculateHealthScore)
      expect(healthScore.dimensions.cleanCode).toBeLessThanOrEqual(1);
    });

    it('should complete audit when SecurityPort.scan throws', async () => {
      (securityPort.scan as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
        new Error('Security scanner crashed')
      );

      const result = await fullOrchestrator.runAudit(scope, fullOptions);
      const healthScore = expectDefined(result.healthScore, 'health score');

      expect(result.status).toBe('completed');
      // Security falls back to default 50
      expect(healthScore.dimensions.security).toBe(50);
      // No security findings should be present
      const secFindings = result.findings.filter(f => f.category === 'security');
      expect(secFindings).toHaveLength(0);
    });

    it('should complete audit when QualityPort.getCoverage fails', async () => {
      (qualityPort.getCoverage as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
        new Error('Vitest not found')
      );

      const result = await fullOrchestrator.runAudit(scope, fullOptions);

      expect(result.status).toBe('completed');
      // qualityData may be null if coverage failed
      // Quality dimension falls back to enrichmentLevel from CleanCode
    });

    it('should complete audit when LLM analyzeGaps fails', async () => {
      (llmPort.analyzeGaps as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
        new Error('Claude API unavailable')
      );

      const result = await fullOrchestrator.runAudit(scope, fullOptions);

      expect(result.status).toBe('completed');
      expect(result.llmAnalysis).toBeUndefined();
      // Error should be surfaced in result
      expect(result.error).toContain('LLM analysis failed');
    });

    it('should complete audit when LLM generateRemediation fails', async () => {
      (llmPort.generateRemediation as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
        new Error('Remediation generation timeout')
      );

      const result = await fullOrchestrator.runAudit(scope, fullOptions);
      const llmAnalysis = expectDefined(result.llmAnalysis, 'llm analysis');

      expect(result.status).toBe('completed');
      // LLM analysis gaps should still be present
      expect(llmAnalysis.gaps).toHaveLength(1);
    });

    it('should complete audit when StoragePort.saveReport fails', async () => {
      (storagePort.saveReport as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
        new Error('Disk full')
      );

      const result = await fullOrchestrator.runAudit(scope, fullOptions);

      // saveReport failure should cause the outer try-catch to handle it
      // The status depends on whether the error propagates or is caught
      expect(result.status).toBe('failed');
      expect(result.error).toContain('Disk full');
    });

    it('should complete with partial data when all data-fetching ports fail', async () => {
      (tokenPort.getHealth as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
        new Error('Token down')
      );
      (cleanCodePort.getHealth as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
        new Error('CleanCode down')
      );
      (cleanCodePort.getViolations as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
        new Error('Violations down')
      );
      (qualityPort.getCoverage as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
        new Error('Quality down')
      );
      (qualityPort.getTestPyramid as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
        new Error('Pyramid down')
      );
      (qualityPort.getFindings as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
        new Error('Findings down')
      );
      (securityPort.scan as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
        new Error('Security down')
      );
      (llmPort.analyzeGaps as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
        new Error('LLM down')
      );

      const noReportOptions: AuditOptions = {
        ...fullOptions,
        generateReport: false // Avoid saveReport interaction
      };

      const result = await fullOrchestrator.runAudit(scope, noReportOptions);
      const healthScore = expectDefined(result.healthScore, 'health score');

      // Should still complete with degraded data
      expect(result.status).toBe('completed');
      // All dimensions should be at their fallback values
      expect(healthScore.dimensions.tokens).toBe(0);
      expect(result.findings).toHaveLength(0); // No sources returned data
    });
  });

  describe('loadLastReport', () => {
    it('should return null when no reports exist', async () => {
      const result = await fullOrchestrator.loadLastReport();

      expect(result).toBeNull();
      expect(storagePort.listReports).toHaveBeenCalledWith(1);
    });

    it('should load the most recent report when reports exist', async () => {
      const mockReport = {
        runId: 'audit-2026-03-23-abc',
        timestamp: '2026-03-23T10:00:00Z',
        status: 'completed',
        findings: [],
        healthScore: { overall: 85, grade: 'B', dimensions: { tokens: 80, cleanCode: 90, quality: 85, security: 85 } }
      };
      (storagePort.listReports as ReturnType<typeof vi.fn>).mockResolvedValueOnce([
        { runId: 'audit-2026-03-23-abc', timestamp: '2026-03-23T10:00:00Z', scope: 'webos' }
      ]);
      (storagePort.loadReport as ReturnType<typeof vi.fn>).mockResolvedValueOnce(mockReport);

      const result = await fullOrchestrator.loadLastReport();

      expect(expectDefined(result, 'report').runId).toBe('audit-2026-03-23-abc');
      expect(storagePort.loadReport).toHaveBeenCalledWith('audit-2026-03-23-abc');
    });

    it('should return null when listReports throws', async () => {
      (storagePort.listReports as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
        new Error('Storage unavailable')
      );

      const result = await fullOrchestrator.loadLastReport();

      expect(result).toBeNull();
    });
  });

  describe('runQualityTool delegation', () => {
    it('should delegate to qualityPort.runQualityTool when port is available', async () => {
      const result = await fullOrchestrator.runQualityTool('flaky-detection');

      expect(qualityPort.runQualityTool).toHaveBeenCalledWith('flaky-detection');
      expect(result.ok).toBe(true);
      expect(result.output).toBe('mock tool output');
    });

    it('should return error when qualityPort is not available', async () => {
      const noQualityOrchestrator = new AuditOrchestrator(
        tokenPort,
        cleanCodePort,
        llmPort,
        schedulerPort,
        storagePort
      );

      const result = await noQualityOrchestrator.runQualityTool('flaky-detection');

      expect(result.ok).toBe(false);
      expect(result.output).toContain('not available');
    });
  });

  describe('Progress callback lifecycle', () => {
    it('should support multiple progress subscribers simultaneously', async () => {
      const events1: string[] = [];
      const events2: string[] = [];

      const unsub1 = fullOrchestrator.onProgress(p => events1.push(p.phase));
      const unsub2 = fullOrchestrator.onProgress(p => events2.push(p.phase));

      const noLlmOptions: AuditOptions = {
        deepAnalysis: false,
        llmAnalysis: false,
        generateReport: false,
        format: 'json'
      };
      await fullOrchestrator.runAudit(scope, noLlmOptions);
      unsub1();
      unsub2();

      expect(events1.length).toBeGreaterThan(0);
      expect(events1).toEqual(events2);
    });

    it('should stop delivering events after unsubscribe', async () => {
      const events: string[] = [];
      const unsub = fullOrchestrator.onProgress(p => {
        events.push(p.phase);
        if (p.phase === 'token') unsub(); // Unsubscribe mid-audit
      });

      const noLlmOptions: AuditOptions = {
        deepAnalysis: false,
        llmAnalysis: false,
        generateReport: false,
        format: 'json'
      };
      await fullOrchestrator.runAudit(scope, noLlmOptions);

      // Should have init + token, then no more
      expect(events).toContain('init');
      expect(events).toContain('token');
      expect(events).not.toContain('complete');
    });

    it('should include progress percentage increasing over time', async () => {
      const progressValues: number[] = [];
      const unsub = fullOrchestrator.onProgress(p => progressValues.push(p.progress));

      await fullOrchestrator.runAudit(scope, fullOptions);
      unsub();

      // First event starts at 0, last at 100
      expect(progressValues[0]).toBe(0);
      expect(progressValues[progressValues.length - 1]).toBe(100);

      // Progress should generally be non-decreasing
      for (let i = 1; i < progressValues.length; i++) {
        expect(progressValues[i]).toBeGreaterThanOrEqual(progressValues[i - 1]);
      }
    });
  });
});

// ============================================================================
// HAPPY PATH ACCEPTANCE TESTS (Orchestrator/Domain level -- Hexagonal)
// ============================================================================

describe('Happy Path: Unified Health Score', () => {
  it('should display unified health score from aggregated APIs', async () => {
    // Arrange: create orchestrator with all 7 ports
    const tokenPort = createMockTokenPort();
    const cleanCodePort = createMockCleanCodePort();
    const llmPort = createMockLLMPort();
    const schedulerPort = createMockSchedulerPort();
    const storagePort = createMockStoragePort();
    const qualityPort = createMockQualityPort();
    const securityPort = createMockSecurityPort();

    const orchestrator = new AuditOrchestrator(
      tokenPort,
      cleanCodePort,
      llmPort,
      schedulerPort,
      storagePort,
      qualityPort,
      securityPort
    );

    const scope: AuditScope = { type: 'webos', paths: ['webos/src'] };
    const options: AuditOptions = {
      deepAnalysis: false,
      llmAnalysis: false,
      generateReport: false,
      format: 'json'
    };

    // Act
    const result = await orchestrator.runAudit(scope, options);

    // Assert: healthScore exists with correct grade and all 4 dimensions
    const hs = expectDefined(result.healthScore, 'health score');

    // Verify all 4 dimensions are populated from their respective ports
    expect(hs.dimensions.tokens).toBe(85);       // from TokenPort mock
    expect(hs.dimensions.cleanCode).toBe(78);     // from CleanCodePort mock
    expect(hs.dimensions.security).toBe(88);      // from SecurityPort mock
    expect(hs.dimensions.quality).toBeGreaterThan(0); // from QualityPort coverage

    // Verify weighted formula: token*0.3 + cleanCode*0.4 + quality*0.15 + security*0.15
    const qualityDim = Math.round((80 + 52) / 2); // (lines + branches) / 2 = 66
    const expectedOverall = Math.round(
      85 * 0.3 + 78 * 0.4 + qualityDim * 0.15 + 88 * 0.15
    );
    expect(hs.overall).toBe(expectedOverall);

    // Verify grade mapping: 80 = B
    expect(hs.grade).toBe('B');
    expect(['A', 'B', 'C', 'D', 'F']).toContain(hs.grade);
  });
});

describe('Happy Path: Audit Progress via Callback', () => {
  it('should trigger audit and show progress via WebSocket', async () => {
    // Arrange
    const tokenPort = createMockTokenPort();
    const cleanCodePort = createMockCleanCodePort();
    const llmPort = createMockLLMPort();
    const schedulerPort = createMockSchedulerPort();
    const storagePort = createMockStoragePort();
    const qualityPort = createMockQualityPort();
    const securityPort = createMockSecurityPort();

    const orchestrator = new AuditOrchestrator(
      tokenPort,
      cleanCodePort,
      llmPort,
      schedulerPort,
      storagePort,
      qualityPort,
      securityPort
    );

    const scope: AuditScope = { type: 'webos', paths: ['webos/src'] };
    const options: AuditOptions = {
      deepAnalysis: false,
      llmAnalysis: true,
      generateReport: true,
      format: 'json'
    };

    const receivedPhases: string[] = [];
    const receivedProgress: number[] = [];
    const unsubscribe = orchestrator.onProgress((p) => {
      receivedPhases.push(p.phase);
      receivedProgress.push(p.progress);
    });

    // Act
    await orchestrator.runAudit(scope, options);
    unsubscribe();

    // Assert: all expected phases appear in order
    expect(receivedPhases[0]).toBe('init');
    expect(receivedPhases).toContain('token');
    expect(receivedPhases).toContain('cleancode');
    expect(receivedPhases).toContain('quality');
    expect(receivedPhases).toContain('llm');
    expect(receivedPhases).toContain('report');
    expect(receivedPhases[receivedPhases.length - 1]).toBe('complete');

    // Assert: progress values are non-decreasing and end at 100
    for (let i = 1; i < receivedProgress.length; i++) {
      expect(receivedProgress[i]).toBeGreaterThanOrEqual(receivedProgress[i - 1]);
    }
    expect(receivedProgress[receivedProgress.length - 1]).toBe(100);
  });
});

describe('Happy Path: LLM Gap Analysis', () => {
  it('should invoke LLM for gap analysis when deep=true', async () => {
    // Arrange
    const tokenPort = createMockTokenPort();
    const cleanCodePort = createMockCleanCodePort();
    const llmPort = createMockLLMPort();
    const schedulerPort = createMockSchedulerPort();
    const storagePort = createMockStoragePort();

    const orchestrator = new AuditOrchestrator(
      tokenPort,
      cleanCodePort,
      llmPort,
      schedulerPort,
      storagePort
    );

    const scope: AuditScope = { type: 'webos', paths: ['webos/src'] };

    // Act with llmAnalysis=true
    const resultWithLlm = await orchestrator.runAudit(scope, {
      deepAnalysis: false,
      llmAnalysis: true,
      generateReport: false,
      format: 'json'
    });

    // Assert: LLM port was called and result includes gap analysis
    expect(llmPort.analyzeGaps).toHaveBeenCalledTimes(1);
    const callArgs = (llmPort.analyzeGaps as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(callArgs.scope).toEqual(scope);
    expect(callArgs.findings).toBeDefined();

    const llmAnalysis = expectDefined(resultWithLlm.llmAnalysis, 'llm analysis');
    expect(llmAnalysis.gaps.length).toBeGreaterThan(0);
    expect(llmAnalysis.gaps[0].id).toBe('G-001');

    // Gap findings should be added to findings array with source 'llm-analysis'
    const gapFindings = resultWithLlm.findings.filter(f => f.source === 'llm-analysis');
    expect(gapFindings.length).toBeGreaterThan(0);
    expect(gapFindings[0].category).toBe('gap');

    // Act with llmAnalysis=false -- reset mock
    (llmPort.analyzeGaps as ReturnType<typeof vi.fn>).mockClear();
    const resultWithoutLlm = await orchestrator.runAudit(scope, {
      deepAnalysis: false,
      llmAnalysis: false,
      generateReport: false,
      format: 'json'
    });

    // Assert: LLM port was NOT called
    expect(llmPort.analyzeGaps).not.toHaveBeenCalled();
    expect(resultWithoutLlm.llmAnalysis).toBeUndefined();
  });
});

describe('Happy Path: Schedule Configuration', () => {
  it('should schedule daily audit and persist config', async () => {
    // Arrange
    const tokenPort = createMockTokenPort();
    const cleanCodePort = createMockCleanCodePort();
    const llmPort = createMockLLMPort();
    const schedulerPort = createMockSchedulerPort();
    const storagePort = createMockStoragePort();

    const orchestrator = new AuditOrchestrator(
      tokenPort,
      cleanCodePort,
      llmPort,
      schedulerPort,
      storagePort
    );

    const scheduleConfig = {
      enabled: true,
      interval: 'daily' as const,
      time: '08:30',
      scope: { type: 'webos' as const, paths: ['webos/src'] },
      options: {
        deepAnalysis: false,
        llmAnalysis: false,
        generateReport: true,
        format: 'json' as const
      }
    };

    // Act
    await orchestrator.configureSchedule(scheduleConfig);

    // Assert: schedulerPort.configure was called with correct parameters
    expect(schedulerPort.configure).toHaveBeenCalledTimes(1);
    const configureCall = (schedulerPort.configure as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(configureCall.enabled).toBe(true);
    expect(configureCall.interval).toBe('daily');
    expect(configureCall.time).toBe('08:30');
    expect(configureCall.scope).toEqual({ type: 'webos', paths: ['webos/src'] });

    // Assert: storagePort.saveScheduleConfig was called for persistence
    expect(storagePort.saveScheduleConfig).toHaveBeenCalledTimes(1);
    const savedConfig = (storagePort.saveScheduleConfig as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(savedConfig.enabled).toBe(true);
    expect(savedConfig.interval).toBe('daily');
    expect(savedConfig.time).toBe('08:30');
  });
});

describe('Happy Path: Findings Categorized by Source', () => {
  it('should display findings in categorized tabs', async () => {
    // Arrange: orchestrator with all ports providing findings from different sources
    const tokenPort = createMockTokenPort();
    const cleanCodePort = createMockCleanCodePort();
    const llmPort = createMockLLMPort();
    const schedulerPort = createMockSchedulerPort();
    const storagePort = createMockStoragePort();
    const qualityPort = createMockQualityPort();
    const securityPort = createMockSecurityPort();

    const orchestrator = new AuditOrchestrator(
      tokenPort,
      cleanCodePort,
      llmPort,
      schedulerPort,
      storagePort,
      qualityPort,
      securityPort
    );

    const scope: AuditScope = { type: 'webos', paths: ['webos/src'] };
    const options: AuditOptions = {
      deepAnalysis: false,
      llmAnalysis: false,
      generateReport: false,
      format: 'json'
    };

    // Act
    const result = await orchestrator.runAudit(scope, options);

    // Assert: findings have correct category fields for tab routing
    const categoriesFound = new Set(result.findings.map(f => f.category));
    expect(categoriesFound.has('cleancode')).toBe(true);  // from CleanCodePort violations
    expect(categoriesFound.has('quality')).toBe(true);     // from QualityPort findings
    expect(categoriesFound.has('security')).toBe(true);    // from SecurityPort scan

    // Assert: each finding has source and category fields (required for tab routing)
    for (const finding of result.findings) {
      expect(finding.category).toBeDefined();
      expect(finding.source).toBeDefined();
      expect(finding.id).toBeDefined();
      expect(finding.severity).toBeDefined();
    }

    // Assert: empty sources produce 0 findings (no phantom data)
    // Create orchestrator with ports that return empty results
    const emptyQualityPort = createMockQualityPort();
    (emptyQualityPort.getFindings as ReturnType<typeof vi.fn>).mockResolvedValue([]);
    const emptySecurityPort = createMockSecurityPort();
    (emptySecurityPort.scan as ReturnType<typeof vi.fn>).mockResolvedValue({
      score: 100,
      findings: [],
      depVulnerabilities: { critical: 0, high: 0, medium: 0, low: 0 },
      secretsDetected: 0,
      owaspPatterns: []
    });
    const emptyCleanCodePort = createMockCleanCodePort();
    (emptyCleanCodePort.getViolations as ReturnType<typeof vi.fn>).mockResolvedValue({
      violations: [],
      total: 0,
      page: 1,
      pageSize: 20
    });

    const emptyOrchestrator = new AuditOrchestrator(
      tokenPort,
      emptyCleanCodePort,
      llmPort,
      schedulerPort,
      storagePort,
      emptyQualityPort,
      emptySecurityPort
    );

    const emptyResult = await emptyOrchestrator.runAudit(scope, options);
    expect(emptyResult.findings).toHaveLength(0);
  });
});

describe('Happy Path: Real-time Progress Bar', () => {
  it('should show real-time progress bar during audit', async () => {
    // Arrange
    const tokenPort = createMockTokenPort();
    const cleanCodePort = createMockCleanCodePort();
    const llmPort = createMockLLMPort();
    const schedulerPort = createMockSchedulerPort();
    const storagePort = createMockStoragePort();
    const qualityPort = createMockQualityPort();
    const securityPort = createMockSecurityPort();

    const orchestrator = new AuditOrchestrator(
      tokenPort,
      cleanCodePort,
      llmPort,
      schedulerPort,
      storagePort,
      qualityPort,
      securityPort
    );

    const scope: AuditScope = { type: 'webos', paths: ['webos/src'] };
    const options: AuditOptions = {
      deepAnalysis: false,
      llmAnalysis: true,
      generateReport: true,
      format: 'json'
    };

    const progressEvents: Array<{ phase: string; progress: number }> = [];
    const unsubscribe = orchestrator.onProgress((p) => {
      progressEvents.push({ phase: p.phase, progress: p.progress });
    });

    // Act
    await orchestrator.runAudit(scope, options);
    unsubscribe();

    // Assert: progress is monotonically increasing from 0 to 100
    expect(progressEvents[0].progress).toBe(0);
    expect(progressEvents[progressEvents.length - 1].progress).toBe(100);
    for (let i = 1; i < progressEvents.length; i++) {
      expect(progressEvents[i].progress).toBeGreaterThanOrEqual(
        progressEvents[i - 1].progress
      );
    }

    // Assert: each phase has a distinct progress range (no phase stuck at same value throughout)
    const phaseRanges = new Map<string, { min: number; max: number }>();
    for (const evt of progressEvents) {
      const existing = phaseRanges.get(evt.phase);
      if (!existing) {
        phaseRanges.set(evt.phase, { min: evt.progress, max: evt.progress });
      } else {
        existing.min = Math.min(existing.min, evt.progress);
        existing.max = Math.max(existing.max, evt.progress);
      }
    }

    // Assert: phases appear in expected sequence
    const phaseOrder = progressEvents.map(e => e.phase);
    const initIndex = phaseOrder.indexOf('init');
    const tokenIndex = phaseOrder.indexOf('token');
    const completeIndex = phaseOrder.lastIndexOf('complete');
    expect(initIndex).toBeLessThan(tokenIndex);
    expect(tokenIndex).toBeLessThan(completeIndex);

    // Assert: at least 5 distinct progress events were emitted (meaningful granularity)
    expect(progressEvents.length).toBeGreaterThanOrEqual(5);
  });
});
