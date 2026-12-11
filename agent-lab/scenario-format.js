/**
 * Scenario format (pure, no I/O).
 *
 * Version 1 scores the text of the answer against word patterns.
 * Version 2 gives the agent a workspace to work in and scores what it left
 * behind with executable checks (a command and the exit code it must return).
 */

export const SCENARIO_ROLES = ['propose', 'holdout'];
export const DEFAULT_TIMEOUT_MS = 300_000;
const DEFAULT_CHECKS_DIR = 'checks';

/**
 * @param {object} scenario
 * @returns {1|2}
 */
export function scenarioVersion(scenario) {
  return scenario?.version === 2 ? 2 : 1;
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim() !== '';
}

function isSafeRelativePath(value) {
  if (!isNonEmptyString(value)) return false;
  const segments = value.split(/[\\/]/);
  const escapes = segments.includes('..');
  const absolute = value.startsWith('/') || /^[A-Za-z]:/.test(value);
  return !escapes && !absolute;
}

function checkErrors(check, index, seenIds) {
  const errors = [];
  const label = `checks[${index}]`;
  if (!isNonEmptyString(check?.id)) {
    errors.push(`${label}.id must be a non-empty string`);
  } else if (seenIds.has(check.id)) {
    errors.push(`${label}.id "${check.id}" is repeated`);
  } else {
    seenIds.add(check.id);
  }
  const command = check?.run;
  const validCommand = Array.isArray(command) && command.length > 0 && command.every(isNonEmptyString);
  if (!validCommand) {
    errors.push(`${label}.run must be a non-empty array of strings (no shell)`);
  }
  const expectedExit = check?.expect_exit;
  if (expectedExit !== undefined && !Number.isInteger(expectedExit)) {
    errors.push(`${label}.expect_exit must be an integer`);
  }
  const weight = check?.weight;
  if (weight !== undefined && !(typeof weight === 'number' && weight > 0)) {
    errors.push(`${label}.weight must be a positive number`);
  }
  return errors;
}

/**
 * @param {object} scenario
 * @returns {string[]} Problems found; empty when the scenario is a valid version 2 scenario.
 */
export function validateScenarioV2(scenario) {
  const errors = [];
  if (!isNonEmptyString(scenario?.id)) errors.push('id must be a non-empty string');
  if (!isNonEmptyString(scenario?.task_prompt)) errors.push('task_prompt must be a non-empty string');

  const targets = scenario?.agent_targets;
  const validTargets = Array.isArray(targets) && targets.length > 0 && targets.every(isNonEmptyString);
  if (!validTargets) errors.push('agent_targets must be a non-empty array of agent names');

  if (!SCENARIO_ROLES.includes(scenario?.role)) {
    errors.push(`role must be one of: ${SCENARIO_ROLES.join(', ')}`);
  }
  if (!isSafeRelativePath(scenario?.workspace)) {
    errors.push('workspace must be a relative path inside the scenario folder');
  }
  const checksDir = scenario?.checks_dir;
  if (checksDir !== undefined && !isSafeRelativePath(checksDir)) {
    errors.push('checks_dir must be a relative path inside the scenario folder');
  }

  const checks = scenario?.checks;
  if (!Array.isArray(checks) || checks.length === 0) {
    errors.push('checks must be a non-empty array');
  } else {
    const seenIds = new Set();
    checks.forEach((check, index) => errors.push(...checkErrors(check, index, seenIds)));
  }

  const timeoutMs = scenario?.limits?.timeout_ms;
  if (timeoutMs !== undefined && !(Number.isInteger(timeoutMs) && timeoutMs > 0)) {
    errors.push('limits.timeout_ms must be a positive integer');
  }
  return errors;
}

/**
 * Fill the optional fields of a valid version 2 scenario.
 *
 * @param {object} scenario
 * @returns {object} Copy with checks_dir, per-check expect_exit/weight and timeout resolved.
 */
export function withScenarioDefaults(scenario) {
  const checks = scenario.checks.map((check) => ({
    id: check.id,
    run: [...check.run],
    expect_exit: check.expect_exit ?? 0,
    weight: check.weight ?? 1,
  }));
  return {
    ...scenario,
    checks_dir: scenario.checks_dir ?? DEFAULT_CHECKS_DIR,
    checks,
    limits: { timeout_ms: scenario.limits?.timeout_ms ?? DEFAULT_TIMEOUT_MS },
  };
}

/**
 * @param {object} scenario
 * @param {'propose'|'holdout'|'all'} role
 * @returns {boolean} Whether the scenario belongs to the requested split.
 *   Version 1 scenarios have no role and count as "propose".
 */
export function matchesRole(scenario, role) {
  if (role === 'all') return true;
  const scenarioRole = scenario.role ?? 'propose';
  return scenarioRole === role;
}
