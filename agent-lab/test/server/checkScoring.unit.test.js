// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { scoreChecks, summarizeSamples } from '../../check-scoring.js';

describe('scoreChecks', () => {
  it('should weigh the passed checks against all of them', () => {
    const results = [
      { id: 'a', passed: true, weight: 3, detail: '' },
      { id: 'b', passed: false, weight: 1, detail: 'exit 1, expected 0: boom' },
    ];

    const scored = scoreChecks(results);

    expect(scored.task_score).toBe(75);
    expect(scored.patterns_hit).toEqual(['a']);
    expect(scored.patterns_missed).toEqual(['b']);
    expect(scored.anti_found).toEqual([]);
    expect(scored.evidence).toBe('1/2 checks passed\n[FAIL] b: exit 1, expected 0: boom');
  });

  it('should score 100 when everything passes and 0 when nothing does', () => {
    const allPassed = scoreChecks([{ id: 'a', passed: true, weight: 1 }]);
    const nonePassed = scoreChecks([{ id: 'a', passed: false, weight: 2 }]);

    expect(allPassed.task_score).toBe(100);
    expect(allPassed.evidence).toBe('1/1 checks passed');
    expect(nonePassed.task_score).toBe(0);
    expect(nonePassed.evidence).toBe('0/1 checks passed\n[FAIL] a: check failed');
  });

  it('should score 0 with no checks at all', () => {
    expect(scoreChecks([]).task_score).toBe(0);
  });
});

describe('summarizeSamples', () => {
  it('should report mean, extremes and spread', () => {
    const summary = summarizeSamples([60, 90, 70]);

    expect(summary).toEqual({ n: 3, mean: 73, min: 60, max: 90, spread: 30 });
  });

  it('should have no spread with one sample', () => {
    expect(summarizeSamples([40])).toEqual({ n: 1, mean: 40, min: 40, max: 40, spread: 0 });
  });

  it('should refuse an empty list', () => {
    expect(() => summarizeSamples([])).toThrow('summarizeSamples needs at least one score');
  });
});
