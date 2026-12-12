// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { matchesRole, validateScenarioV2, withScenarioDefaults } from '../../scenario-format.js';

function validScenario(overrides = {}) {
  return {
    version: 2,
    id: 'SCENARIO-BACK-002',
    task_prompt: 'Fix the file',
    agent_targets: ['mais_back_worker_two'],
    role: 'propose',
    workspace: 'workspace',
    checks: [{ id: 'tests-pass', run: ['node', '.rsi-checks/a.check.js'] }],
    ...overrides,
  };
}

describe('validateScenarioV2', () => {
  it('should accept a complete scenario', () => {
    expect(validateScenarioV2(validScenario())).toEqual([]);
  });

  it('should refuse a scenario of another version, or without one', () => {
    const { version: _version, ...withoutVersion } = validScenario();

    expect(validateScenarioV2(withoutVersion)).toEqual(['version must be 2']);
    expect(validateScenarioV2(validScenario({ version: 1 }))).toEqual(['version must be 2']);
  });

  it('should name every missing required field', () => {
    const errors = validateScenarioV2({ version: 2 });

    expect(errors).toEqual([
      'id must be a non-empty string',
      'task_prompt must be a non-empty string',
      'agent_targets must be a non-empty array of agent names',
      'role must be one of: propose, holdout',
      'workspace must be a relative path inside the scenario folder',
      'checks must be a non-empty array',
    ]);
  });

  it('should refuse a workspace or checks folder that leaves the scenario folder', () => {
    const escaping = validateScenarioV2(validScenario({ workspace: '../other' }));
    const absolute = validateScenarioV2(validScenario({ workspace: '/etc' }));
    const checksEscaping = validateScenarioV2(validScenario({ checks_dir: 'a/../../b' }));

    expect(escaping).toEqual(['workspace must be a relative path inside the scenario folder']);
    expect(absolute).toEqual(['workspace must be a relative path inside the scenario folder']);
    expect(checksEscaping).toEqual(['checks_dir must be a relative path inside the scenario folder']);
  });

  it('should refuse a check written as a shell string', () => {
    const scenario = validScenario({ checks: [{ id: 'a', run: 'node test.js && rm -rf x' }] });

    expect(validateScenarioV2(scenario)).toEqual(['checks[0].run must be a non-empty array of strings (no shell)']);
  });

  it('should refuse repeated check ids, bad exit codes and bad weights', () => {
    const checks = [
      { id: 'a', run: ['node', 'a.js'] },
      { id: 'a', run: ['node', 'b.js'], expect_exit: 'zero', weight: 0 },
    ];

    const errors = validateScenarioV2(validScenario({ checks }));

    expect(errors).toEqual([
      'checks[1].id "a" is repeated',
      'checks[1].expect_exit must be an integer',
      'checks[1].weight must be a positive number',
    ]);
  });

  it('should refuse a timeout that is not a positive integer', () => {
    const errors = validateScenarioV2(validScenario({ limits: { timeout_ms: -5 } }));

    expect(errors).toEqual(['limits.timeout_ms must be a positive integer']);
  });
});

describe('withScenarioDefaults', () => {
  it('should fill the optional fields and leave the original untouched', () => {
    const scenario = validScenario();

    const resolved = withScenarioDefaults(scenario);

    expect(resolved.checks_dir).toBe('checks');
    expect(resolved.limits).toEqual({ timeout_ms: 300000 });
    expect(resolved.checks).toEqual([{ id: 'tests-pass', run: ['node', '.rsi-checks/a.check.js'], expect_exit: 0, weight: 1 }]);
    expect(scenario.checks[0].weight).toBeUndefined();
  });

  it('should keep the values the scenario gives', () => {
    const checks = [{ id: 'fails-on-bug', run: ['node', 'x.js'], expect_exit: 1, weight: 3 }];

    const resolved = withScenarioDefaults(validScenario({ checks, checks_dir: 'hidden', limits: { timeout_ms: 1000 } }));

    expect(resolved.checks[0].expect_exit).toBe(1);
    expect(resolved.checks[0].weight).toBe(3);
    expect(resolved.checks_dir).toBe('hidden');
    expect(resolved.limits.timeout_ms).toBe(1000);
  });
});

describe('matchesRole', () => {
  it('should select by split', () => {
    expect(matchesRole({ role: 'holdout' }, 'holdout')).toBe(true);
    expect(matchesRole({ role: 'holdout' }, 'propose')).toBe(false);
    expect(matchesRole({ role: 'holdout' }, 'all')).toBe(true);
    expect(matchesRole({ role: 'propose' }, 'propose')).toBe(true);
    expect(matchesRole({ role: 'propose' }, 'holdout')).toBe(false);
  });
});
