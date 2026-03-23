import { describe, it, expect } from 'vitest';
import type {
  AgentScore,
  EvalBenchmarkResult,
  IterStatus,
  RsiGapAnalysis,
  RsiPatch,
  RsiCycleResult,
  RsiHistoryEntry,
  SseEvent,
  ApiResponse,
  BehavioralScenario,
  ScenarioResult
} from '../../src/types/eval';

describe('TypeScript Interfaces', () => {
  it('AgentScore has required fields', () => {
    const score: AgentScore = {
      agent: 'test', tier: 'emerald', sc: 80, cq: 85, td: 70, op: 90, total: 81, grade: 'B', classification: 'PROFESSIONAL'
    };
    expect(score.agent).toBe('test');
    expect(score.total).toBe(81);
  });

  it('IterStatus tracks iteration state', () => {
    const status: IterStatus = { iteration: 1, status: 'running', progress: 50, message: 'working' };
    expect(status.status).toBe('running');
  });

  it('RsiGapAnalysis captures dimension gaps', () => {
    const gap: RsiGapAnalysis = { dimension: 'td', actual: 60, target: 80, delta: 20, severity: 'MEDIUM' };
    expect(gap.delta).toBe(20);
  });

  it('RsiHistoryEntry tracks cycle history', () => {
    const entry: RsiHistoryEntry = {
      agent: 'mais_cto', timestamp: '2026-03-10', status: 'IMPROVED',
      delta: 5, grade: 'S', utility: 0.8, reward: 1.0, uses: 3
    };
    expect(entry.status).toBe('IMPROVED');
  });

  it('ApiResponse wraps data with error', () => {
    const resp: ApiResponse<string> = { ok: false, error: 'not found' };
    expect(resp.ok).toBe(false);
  });

  it('BehavioralScenario defines patterns', () => {
    const scenario: BehavioralScenario = {
      id: 'TEST-001', domain: 'back', name: 'test',
      description: 'test scenario',
      expected_patterns: ['a'], anti_patterns: ['b'],
      scoring: { weight: 1, pass_threshold: 0.6 }
    };
    expect(scenario.expected_patterns).toHaveLength(1);
  });

  it('ScenarioResult captures evaluation', () => {
    const result: ScenarioResult = {
      scenario_id: 'TEST-001', scenario_name: 'test', agent: 'mais_cto',
      expected_matched: '3/5', anti_matched: '0/2', score: 85, passed: true
    };
    expect(result.passed).toBe(true);
  });

  it('SseEvent has type and data', () => {
    const event: SseEvent = { type: 'progress', data: 'working', timestamp: '2026-03-10' };
    expect(event.type).toBe('progress');
  });

  it('SseEvent accepts pipeline and iter event variants', () => {
    const pipelineEvent: SseEvent = {
      type: 'pipeline:step',
      data: { step: 1, name: 'ANALYZE', loop: 1 },
      timestamp: '2026-03-10',
    };
    const iterEvent: SseEvent = {
      type: 'iter:done',
      data: { iteration: 2, status: 'done' },
      timestamp: '2026-03-10',
    };
    expect(pipelineEvent.type).toBe('pipeline:step');
    expect(iterEvent.type).toBe('iter:done');
  });

  it('EvalBenchmarkResult structure', () => {
    const benchmark: EvalBenchmarkResult = {
      generated: '2026-03-10', iteration: 4, agents: [],
      regression: { regressions: [], improvements: [] },
      byTier: {}, byDomain: {}
    };
    expect(benchmark.iteration).toBe(4);
  });

  it('RsiPatch tracks write operations', () => {
    const patch: RsiPatch = {
      agent: 'mais_cto', path: '.claude/agent-memory/mais_cto/MEMORY.md',
      dryRun: false, patchSize: 200, applied: true, timestamp: '2026-03-10'
    };
    expect(patch.applied).toBe(true);
  });

  it('RsiCycleResult captures metrics', () => {
    const cycle: RsiCycleResult = {
      generated: '2026-03-10', iteration: 6, duration_ms: 5000,
      agents_diagnosed: 3, agents_patched: 2, improved: 1, regressed: 0, stable: 1
    };
    expect(cycle.agents_diagnosed).toBe(3);
  });
});
