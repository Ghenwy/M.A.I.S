// @vitest-environment node
import { readFileSync, readdirSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { fileURLToPath } from 'url';
import { describe, expect, it } from 'vitest';
import {
  averageScore,
  buildBenchmarkRow,
  buildSampledRow,
  computeGrade,
  findAgentTier,
  findDocScore,
  harnessUnavailable,
  isHarnessFailure,
  REPORT_EXCERPT_CHARS,
  resolveReportMode,
  toHarnessResult,
  totalCost,
  UNKNOWN_TIER,
} from '../../benchmark-scoring.js';

function okRun(overrides = {}) {
  return { ok: true, output: 'const a = 1;\n', failure: null, exit_code: 0, elapsed_ms: 1200, cost_usd: 0.0123, num_turns: 2, ...overrides };
}

describe('toHarnessResult', () => {
  it('should pass the answer, the cost and the turns of a successful run', () => {
    const result = toHarnessResult(okRun());

    expect(result).toEqual({ output: 'const a = 1;\n', elapsed_ms: 1200, exit_code: 0, error: null, cost_usd: 0.0123, num_turns: 2 });
    expect(isHarnessFailure(result)).toBe(false);
  });

  it('should mark a failed run as a harness failure and drop any text', () => {
    const failedRun = okRun({ ok: false, output: 'ignored', failure: 'claude reported an error (api_error): Authentication error' });

    const result = toHarnessResult(failedRun);

    expect(result.output).toBe('');
    expect(result.error).toBe('HARNESS_UNAVAILABLE: claude reported an error (api_error): Authentication error');
    expect(result.cost_usd).toBe(0.0123);
    expect(isHarnessFailure(result)).toBe(true);
  });

  it('should report unknown cost and turns as null', () => {
    const result = toHarnessResult({ ok: true, output: 'x', failure: null, exit_code: 0, elapsed_ms: 1 });

    expect(result.cost_usd).toBeNull();
    expect(result.num_turns).toBeNull();
  });
});

describe('harnessUnavailable', () => {
  it('should build a harness failure for a run that was never attempted', () => {
    const result = harnessUnavailable('claude binary not found', 127);

    expect(result).toEqual({ output: '', elapsed_ms: 0, exit_code: 127, error: 'HARNESS_UNAVAILABLE: claude binary not found', cost_usd: null, num_turns: null });
    expect(isHarnessFailure(result)).toBe(true);
  });
});

describe('totalCost', () => {
  it('should add the known costs and skip the unknown ones', () => {
    const total = totalCost([0.5, null, 0.25]);

    expect(total).toBe(0.75);
  });

  it('should return null when no run reported a cost', () => {
    expect(totalCost([null, null])).toBeNull();
    expect(totalCost([])).toBeNull();
  });
});

describe('findDocScore', () => {
  const staticBenchmark = { scores: [{ agent: 'mais_back_worker_one', total: 78 }, { agent: 'mais_cto', total: 71 }] };

  it('should return the static total of the agent', () => {
    expect(findDocScore(staticBenchmark, 'mais_back_worker_one')).toBe(78);
  });

  it('should read the agents list written by the current autopilot', () => {
    const currentShape = { agents: [{ agent: 'mais_cto', total: 71 }] };

    expect(findDocScore(currentShape, 'mais_cto')).toBe(71);
  });

  it('should return null when the agent was not measured', () => {
    expect(findDocScore(staticBenchmark, 'mais_qa_one')).toBeNull();
  });

  it('should return null when there is no static benchmark', () => {
    expect(findDocScore(null, 'mais_cto')).toBeNull();
    expect(findDocScore({ agents: 35 }, 'mais_cto')).toBeNull();
  });
});

describe('findAgentTier', () => {
  const agentIndex = {
    agents: [
      { name: 'mais_backend', tier: 'specialist' },
      { name: 'mais_rag_analyst', tier: 'skill-scoped' },
      { name: 'mais_without_tier' },
    ],
  };

  it('should return the tier the index records for the agent', () => {
    expect(findAgentTier(agentIndex, 'mais_backend')).toBe('specialist');
    expect(findAgentTier(agentIndex, 'mais_rag_analyst')).toBe('skill-scoped');
  });

  it('should not guess a tier from the agent name', () => {
    expect(findAgentTier(agentIndex, 'mais_back_worker_one')).toBe(UNKNOWN_TIER);
    expect(findAgentTier(agentIndex, 'mais_cto')).toBe(UNKNOWN_TIER);
  });

  it('should answer unknown when the entry has no tier or the index is missing or malformed', () => {
    expect(findAgentTier(agentIndex, 'mais_without_tier')).toBe(UNKNOWN_TIER);
    expect(findAgentTier(null, 'mais_backend')).toBe(UNKNOWN_TIER);
    expect(findAgentTier({ agents: 14 }, 'mais_backend')).toBe(UNKNOWN_TIER);
  });

  it('should find a tier in the real index for every agent a scenario targets', () => {
    const agentLabDir = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
    const indexPath = resolve(agentLabDir, '..', '.claude', 'core', 'index', 'agents.json');
    const realIndex = JSON.parse(readFileSync(indexPath, 'utf8'));
    const scenariosDir = join(agentLabDir, 'scenarios');
    const scenarioFiles = readdirSync(scenariosDir, { recursive: true })
      .filter((relativePath) => relativePath.endsWith('scenario.json'));
    const targetLists = scenarioFiles.map((relativePath) => {
      const scenarioText = readFileSync(join(scenariosDir, relativePath), 'utf8');
      return JSON.parse(scenarioText).agent_targets;
    });
    const targets = [...new Set(targetLists.flat())];

    expect(targets.length).toBeGreaterThan(0);
    for (const agentName of targets) {
      expect(findAgentTier(realIndex, agentName), agentName).not.toBe(UNKNOWN_TIER);
    }
  });
});

describe('buildBenchmarkRow', () => {
  const evalResult = {
    task_score: 58,
    patterns_hit: ['catch', 'app.use'],
    patterns_missed: ['timeout', 'z.object', 'pool.query'],
    anti_found: [],
    evidence: '[2/5] | code',
  };

  it('should weigh task 60/40 with the static score on a real run', () => {
    const taskResult = { output: 'code', elapsed_ms: 900, exit_code: 0, error: null };

    const row = buildBenchmarkRow({ agentName: 'mais_back_worker_one', tier: 'emerald', taskResult, evalResult, docScore: 78 });

    expect(row.mode).toBe('REAL');
    expect(row.task_score).toBe(58);
    expect(row.doc_score).toBe(78);
    expect(row.combined).toBe(66);
    expect(row.grade).toBe('D');
    expect(row.harness_error).toBeUndefined();
    expect(row.task_evidence.patterns_missed).toEqual(['timeout', 'z.object', 'pool.query']);
    expect(row.task_evidence.elapsed_ms).toBe(900);
  });

  it('should use the task score alone when the static score is unknown', () => {
    const taskResult = { output: 'code', elapsed_ms: 900, exit_code: 0, error: null };

    const row = buildBenchmarkRow({ agentName: 'mais_back_worker_one', tier: 'emerald', taskResult, evalResult, docScore: null });

    expect(row.doc_score).toBeNull();
    expect(row.combined).toBe(58);
    expect(row.grade).toBe('F');
  });

  it('should not score the task nor report missed patterns when the harness failed', () => {
    const taskResult = { output: '', elapsed_ms: 1031, exit_code: 1, error: 'HARNESS_UNAVAILABLE: claude exited with status 1' };

    const row = buildBenchmarkRow({ agentName: 'mais_back_worker_one', tier: 'emerald', taskResult, evalResult: null, docScore: 78 });

    expect(row.mode).toBe('DOC_ONLY');
    expect(row.task_score).toBeNull();
    expect(row.combined).toBe(78);
    expect(row.grade).toBe('C');
    expect(row.harness_error).toBe('HARNESS_UNAVAILABLE: claude exited with status 1');
    expect(row.task_evidence.patterns_hit).toEqual([]);
    expect(row.task_evidence.patterns_missed).toEqual([]);
    expect(row.task_evidence.anti_found).toEqual([]);
    expect(row.task_evidence.evidence).toBe('[NOT RUN] HARNESS_UNAVAILABLE: claude exited with status 1');
  });

  it('should leave every score empty when the harness failed and nothing was measured', () => {
    const taskResult = { output: '', elapsed_ms: 0, exit_code: 127, error: 'HARNESS_UNAVAILABLE: claude binary not found' };

    const row = buildBenchmarkRow({ agentName: 'mais_cto', tier: 'challenger', taskResult, evalResult: null, docScore: null });

    expect(row.task_score).toBeNull();
    expect(row.doc_score).toBeNull();
    expect(row.combined).toBeNull();
    expect(row.grade).toBeNull();
  });
});

describe('resolveReportMode', () => {
  it('should be REAL only when every row ran for real', () => {
    expect(resolveReportMode([{ mode: 'REAL' }, { mode: 'REAL' }])).toBe('REAL');
  });

  it('should be DOC_ONLY when no row ran', () => {
    expect(resolveReportMode([{ mode: 'DOC_ONLY' }])).toBe('DOC_ONLY');
    expect(resolveReportMode([])).toBe('DOC_ONLY');
  });

  it('should be MIXED when only some rows ran', () => {
    expect(resolveReportMode([{ mode: 'REAL' }, { mode: 'DOC_ONLY' }])).toBe('MIXED');
  });
});

describe('averageScore and computeGrade', () => {
  it('should average only the measured values', () => {
    expect(averageScore([60, null, 71])).toBe(66);
  });

  it('should return null when nothing was measured', () => {
    expect(averageScore([null, null])).toBeNull();
    expect(computeGrade(null)).toBeNull();
  });

  it('should grade on the benchmark scale', () => {
    expect(computeGrade(90)).toBe('A');
    expect(computeGrade(89)).toBe('B');
    expect(computeGrade(70)).toBe('C');
    expect(computeGrade(60)).toBe('D');
    expect(computeGrade(59)).toBe('F');
  });
});

describe('buildSampledRow', () => {
  const scenario = { id: 'SCENARIO-BACK-002', role: 'holdout', version: 2 };

  function sample(taskScore, cost) {
    const taskResult = { output: 'done', elapsed_ms: 10, exit_code: 0, error: null, cost_usd: cost, num_turns: 2 };
    const evalResult = { task_score: taskScore, patterns_hit: [`hit-${taskScore}`], patterns_missed: [`miss-${taskScore}`], anti_found: [], evidence: `evidence ${taskScore}` };
    return { taskResult, evalResult };
  }

  it('should score the mean of the samples and show the evidence of the weakest one', () => {
    const samples = [sample(90, 0.01), sample(60, 0.02), sample(70, 0.03)];

    const row = buildSampledRow({ agentName: 'mais_back_worker_two', tier: 'emerald', scenario, samples, docScore: null });

    expect(row.mode).toBe('REAL');
    expect(row.task_score).toBe(73);
    expect(row.combined).toBe(73);
    expect(row.sample_scores).toEqual([90, 60, 70]);
    expect(row.task_score_spread).toBe(30);
    expect(row.cost_usd).toBeCloseTo(0.06, 10);
    expect(row.task_evidence.evidence).toBe('evidence 60');
    expect(row.task_evidence.patterns_missed).toEqual(['miss-60']);
    expect(row.scenario_id).toBe('SCENARIO-BACK-002');
    expect(row.role).toBe('holdout');
    expect(row.scoring).toBe('checks');
  });

  it('should count, per check of the scenario, the samples that passed it', () => {
    const withChecks = { ...scenario, checks: [{ id: 'hit-90', weight: 2 }, { id: 'hit-60', weight: 1 }, { id: 'never' }] };
    const samples = [sample(90, 0.01), sample(60, 0.02), sample(90, 0.03)];

    const row = buildSampledRow({ agentName: 'mais_backend', tier: 'specialist', scenario: withChecks, samples, docScore: null });

    expect(row.check_passes).toEqual([
      { id: 'hit-90', weight: 2, passed: 2 },
      { id: 'hit-60', weight: 1, passed: 1 },
      { id: 'never', weight: 1, passed: 0 },
    ]);
  });

  it('should keep the start of each final message, in sample order', () => {
    const longReport = { ...sample(80, 0.01), taskResult: { ...sample(80, 0.01).taskResult, output: 'x'.repeat(REPORT_EXCERPT_CHARS + 50) } };
    const samples = [sample(90, 0.01), longReport];

    const row = buildSampledRow({ agentName: 'mais_backend', tier: 'specialist', scenario, samples, docScore: null });

    expect(row.agent_reports).toHaveLength(2);
    expect(row.agent_reports[0]).toBe('done');
    expect(row.agent_reports[1]).toHaveLength(REPORT_EXCERPT_CHARS);
  });

  it('should mark the whole row not run when one sample could not run', () => {
    const failedTask = { output: '', elapsed_ms: 5, exit_code: 0, error: 'HARNESS_UNAVAILABLE: timed out after 300000ms', cost_usd: null, num_turns: null };
    const samples = [sample(90, 0.01), { taskResult: failedTask, evalResult: null }];

    const row = buildSampledRow({ agentName: 'mais_back_worker_two', tier: 'emerald', scenario, samples, docScore: 78 });

    expect(row.mode).toBe('DOC_ONLY');
    expect(row.task_score).toBeNull();
    expect(row.harness_error).toBe('HARNESS_UNAVAILABLE: timed out after 300000ms');
    expect(row.sample_scores).toEqual([]);
    expect(row.task_score_spread).toBeNull();
    expect(row.cost_usd).toBe(0.01);
  });

  it('should label a version 1 scenario as scored by patterns in the propose split', () => {
    const row = buildSampledRow({ agentName: 'a', tier: 'emerald', scenario: { id: 'SCENARIO-BACK-001' }, samples: [sample(50, null)], docScore: null });

    expect(row.scoring).toBe('patterns');
    expect(row.role).toBe('propose');
    expect(row.cost_usd).toBeNull();
  });
});
