/**
 * Unit tests: comparison of an installed-definition run with a baseline run,
 * and the acceptance test of the bench. Pure functions, no I/O.
 */

// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  MIN_MEAN_DELTA,
  acceptBench,
  compareReports,
  minimalDefinition,
  weightedPassRate,
} from '../../benchmark-compare.js';

const CHECKS = [
  { id: 'does-the-work', weight: 6 },
  { id: 'edge-case', weight: 2 },
  { id: 'report-declares-gap', weight: 2 },
];

function row({ scenario = 'S-1', passes, samples = 3, spread = 0, mode = 'REAL' }) {
  const checkPasses = CHECKS.map((check, index) => ({ ...check, passed: passes[index] }));
  return {
    agent: 'mais_backend',
    scenario_id: scenario,
    mode,
    sample_scores: Array.from({ length: samples }, () => 0),
    task_score_spread: spread,
    check_passes: checkPasses,
  };
}

function report(rows) {
  return { agents: rows };
}

describe('minimalDefinition', () => {
  it('should keep the frontmatter and replace the body with one line', () => {
    const definition = '---\nname: mais_qa\ntools: Read, Edit\n---\n\nYou write tests.\n\n## How to work\n- many rules\n';

    const baseline = minimalDefinition(definition);

    expect(baseline).toBe('---\nname: mais_qa\ntools: Read, Edit\n---\n\nDo the task you are given.\n');
  });

  it('should refuse a definition without frontmatter', () => {
    expect(() => minimalDefinition('You write tests.\n')).toThrow('no frontmatter');
  });
});

describe('weightedPassRate', () => {
  it('should weight each check by how many samples passed it', () => {
    const checkPasses = [{ id: 'a', weight: 3, passed: 3 }, { id: 'b', weight: 1, passed: 0 }];

    expect(weightedPassRate(checkPasses, 3, () => true)).toBe(75);
  });

  it('should leave out the checks the filter drops, and give null when none is left', () => {
    const checkPasses = [{ id: 'a', weight: 3, passed: 1 }, { id: 'report-x', weight: 1, passed: 3 }];
    const noReport = (id) => !id.startsWith('report-');

    expect(weightedPassRate(checkPasses, 3, noReport)).toBe(33.3);
    expect(weightedPassRate(checkPasses, 3, () => false)).toBeNull();
    expect(weightedPassRate(checkPasses, 0, () => true)).toBeNull();
  });
});

describe('compareReports', () => {
  it('should pair rows by agent and scenario and compute both deltas', () => {
    const installed = report([row({ passes: [3, 3, 3] })]);
    const baseline = report([row({ passes: [3, 0, 0] })]);

    const { scenarios, unmatched } = compareReports(installed, baseline);

    expect(unmatched).toEqual([]);
    expect(scenarios).toHaveLength(1);
    expect(scenarios[0].agent_run.mean).toBe(100);
    expect(scenarios[0].baseline_run.mean).toBe(60);
    expect(scenarios[0].delta).toBe(40);
    expect(scenarios[0].task_only_delta).toBe(25);
    expect(scenarios[0].checks[2]).toEqual({ id: 'report-declares-gap', weight: 2, agent_rate: 1, baseline_rate: 0 });
  });

  it('should list as unmatched a row missing from the baseline or not run in either report', () => {
    const installed = report([row({ scenario: 'S-1', passes: [3, 3, 3] }), row({ scenario: 'S-2', passes: [3, 3, 3] })]);
    const baseline = report([row({ scenario: 'S-1', passes: [3, 3, 3], mode: 'DOC_ONLY' })]);

    const { scenarios, unmatched } = compareReports(installed, baseline);

    expect(scenarios).toEqual([]);
    expect(unmatched).toEqual(['mais_backend::S-1', 'mais_backend::S-2']);
  });
});

describe('acceptBench', () => {
  it('should pass when the installed definition is clearly better, above the noise, and below 100 somewhere', () => {
    const installed = report([row({ scenario: 'S-1', passes: [3, 2, 3], spread: 10 }), row({ scenario: 'S-2', passes: [3, 3, 3] })]);
    const baseline = report([row({ scenario: 'S-1', passes: [2, 0, 0], spread: 10 }), row({ scenario: 'S-2', passes: [3, 1, 0] })]);
    const comparison = compareReports(installed, baseline);

    const verdict = acceptBench(comparison);

    expect(verdict.failures).toEqual([]);
    expect(verdict.passed).toBe(true);
    expect(verdict.mean_delta).toBeGreaterThanOrEqual(MIN_MEAN_DELTA);
    expect(verdict.scenarios_below_100).toBe(1);
  });

  it('should fail when the gap comes only from the report checks', () => {
    const installed = report([row({ passes: [3, 2, 3] })]);
    const baseline = report([row({ passes: [3, 2, 0] })]);

    const verdict = acceptBench(compareReports(installed, baseline));

    expect(verdict.passed).toBe(false);
    expect(verdict.mean_delta).toBe(20);
    expect(verdict.failures.some((failure) => failure.startsWith('delta without report checks 0'))).toBe(true);
  });

  it('should fail when the installed definition scores 100 everywhere', () => {
    const installed = report([row({ passes: [3, 3, 3] })]);
    const baseline = report([row({ passes: [0, 0, 0] })]);

    const verdict = acceptBench(compareReports(installed, baseline));

    expect(verdict.failures).toEqual(['the installed definition scores 100 everywhere: nothing left to improve']);
  });

  it('should fail when the gap is within the noise between samples, or there are too few samples', () => {
    const installed = report([row({ passes: [3, 2, 3], spread: 40, samples: 3 })]);
    const baseline = report([row({ passes: [2, 1, 1], spread: 0, samples: 2 })]);

    const verdict = acceptBench(compareReports(installed, baseline));

    expect(verdict.passed).toBe(false);
    expect(verdict.failures.some((failure) => failure.includes('widest sample spread (40)'))).toBe(true);
    expect(verdict.failures.some((failure) => failure.includes('at least 3 samples, the fewest was 2'))).toBe(true);
  });

  it('should fail with a reason when no scenario ran in both reports', () => {
    const verdict = acceptBench({ scenarios: [], unmatched: ['mais_backend::S-1'] });

    expect(verdict).toEqual({ passed: false, mean_delta: null, task_only_delta: null, noise: null, scenarios_below_100: 0, failures: ['no scenario ran in both reports'] });
  });
});
