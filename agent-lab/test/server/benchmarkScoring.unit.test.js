// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  averageScore,
  buildBenchmarkRow,
  classifyHarnessResult,
  computeGrade,
  findDocScore,
  isHarnessFailure,
  resolveReportMode,
} from '../../benchmark-scoring.js';

const TIMEOUT_MS = 90_000;

describe('classifyHarnessResult', () => {
  it('should return the agent output when claude exits 0 with text', () => {
    const result = classifyHarnessResult({ status: 0, stdout: 'const a = 1;\n', stderr: '' }, 1200, TIMEOUT_MS);

    expect(result).toEqual({ output: 'const a = 1;\n', elapsed_ms: 1200, exit_code: 0, error: null });
    expect(isHarnessFailure(result)).toBe(false);
  });

  it('should keep stderr as a plain warning when the run succeeded', () => {
    const result = classifyHarnessResult({ status: 0, stdout: 'answer', stderr: ' deprecation notice \n' }, 5, TIMEOUT_MS);

    expect(result.error).toBe('deprecation notice');
    expect(isHarnessFailure(result)).toBe(false);
  });

  it('should treat a non-zero exit as a harness failure and drop the printed text', () => {
    const spawnResult = { status: 1, stdout: 'Authentication error · not signed in\n', stderr: '' };

    const result = classifyHarnessResult(spawnResult, 1031, TIMEOUT_MS);

    expect(result.output).toBe('');
    expect(result.exit_code).toBe(1);
    expect(result.error).toBe('HARNESS_UNAVAILABLE: claude exited with status 1: Authentication error · not signed in');
    expect(isHarnessFailure(result)).toBe(true);
  });

  it('should truncate the failure detail to 200 characters', () => {
    const longText = 'x'.repeat(500);

    const result = classifyHarnessResult({ status: 2, stdout: '', stderr: longText }, 1, TIMEOUT_MS);

    const expectedDetail = 'x'.repeat(200);
    expect(result.error).toBe(`HARNESS_UNAVAILABLE: claude exited with status 2: ${expectedDetail}`);
  });

  it('should report a timeout as a harness failure', () => {
    const spawnResult = { error: { code: 'ETIMEDOUT', message: 'spawnSync claude ETIMEDOUT' }, status: null, stdout: '' };

    const result = classifyHarnessResult(spawnResult, 90_001, TIMEOUT_MS);

    expect(result.error).toBe('HARNESS_UNAVAILABLE: timed out after 90000ms');
    expect(result.exit_code).toBe(1);
    expect(result.output).toBe('');
  });

  it('should report a spawn error with its message', () => {
    const spawnResult = { error: { code: 'ENOENT', message: 'spawnSync claude ENOENT' }, status: null };

    const result = classifyHarnessResult(spawnResult, 3, TIMEOUT_MS);

    expect(result.error).toBe('HARNESS_UNAVAILABLE: spawnSync claude ENOENT');
  });

  it('should treat empty output with exit 0 as a harness failure', () => {
    const result = classifyHarnessResult({ status: 0, stdout: '  \n', stderr: '' }, 10, TIMEOUT_MS);

    expect(result.error).toBe('HARNESS_UNAVAILABLE: claude returned empty output');
    expect(isHarnessFailure(result)).toBe(true);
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
