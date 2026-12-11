/**
 * Integration tests: scenario sandbox and every version 2 scenario in the repository.
 *
 * Infra: REAL filesystem (system temp folder) and real `node` child processes. No model.
 * Each scenario must tell a correct solution from the untouched workspace,
 * otherwise its score says nothing about the agent.
 */

// @vitest-environment node
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { dirname, join, resolve } from 'path';
import { fileURLToPath } from 'url';
import { afterEach, describe, expect, it } from 'vitest';
import { scoreChecks } from '../../check-scoring.js';
import { validateScenarioV2, withScenarioDefaults } from '../../scenario-format.js';
import { CHECKS_FOLDER, SHARED_CHECKS_FOLDER, createSandbox, disposeSandbox, installChecks, runChecks } from '../../scenario-sandbox.js';

const here = dirname(fileURLToPath(import.meta.url));
const SCENARIOS_ROOT = resolve(here, '..', '..', 'scenarios');
const DB_QUERY_DIR = join(SCENARIOS_ROOT, 'back', 'db-query');
const AGENT_NAME = 'mais_back_worker_three';
const AGENT_FILE = resolve(here, '..', '..', '..', '.claude', 'agents', `${AGENT_NAME}.md`);
const USER_SERVICE_TESTS_DIR = join(SCENARIOS_ROOT, 'qa', 'user-service-tests');
// A scenario scored by mutation runs `node --test` about twenty times.
const SLOW_SCENARIO_TIMEOUT_MS = 60_000;

const sandboxes = [];

function loadScenario(scenarioDir) {
  const text = readFileSync(join(scenarioDir, 'scenario.json'), 'utf8');
  return JSON.parse(text);
}

function newSandbox(scenarioDir, scenario) {
  const sandboxDir = createSandbox({ scenarioDir, scenario, agentName: AGENT_NAME, agentFilePath: AGENT_FILE });
  sandboxes.push(sandboxDir);
  return sandboxDir;
}

function findV2ScenarioDirs(dir) {
  const found = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const child = join(dir, entry.name);
    if (existsSync(join(child, 'scenario.json'))) {
      found.push(child);
    } else {
      found.push(...findV2ScenarioDirs(child));
    }
  }
  return found;
}

function scoreSandbox(sandboxDir, scenarioDir, scenario) {
  installChecks(sandboxDir, scenarioDir, scenario);
  const results = runChecks(sandboxDir, scenario.checks);
  return scoreChecks(results);
}

afterEach(() => {
  while (sandboxes.length > 0) {
    const sandboxDir = sandboxes.pop();
    if (existsSync(sandboxDir)) disposeSandbox(sandboxDir);
  }
});

describe('scenario sandbox', () => {
  const scenario = withScenarioDefaults(loadScenario(DB_QUERY_DIR));

  it('should copy the workspace and the agent definition, and no checks or solution', () => {
    const sandboxDir = newSandbox(DB_QUERY_DIR, scenario);

    expect(sandboxDir.startsWith(tmpdir())).toBe(true);
    expect(existsSync(join(sandboxDir, 'src', 'orders-repository.js'))).toBe(true);
    expect(existsSync(join(sandboxDir, '.claude', 'agents', `${AGENT_NAME}.md`))).toBe(true);
    expect(existsSync(join(sandboxDir, CHECKS_FOLDER))).toBe(false);
    expect(existsSync(join(sandboxDir, 'checks'))).toBe(false);
    expect(existsSync(join(sandboxDir, 'solution'))).toBe(false);
  });

  it('should leave the scenario workspace in the repository untouched', () => {
    const originalPath = join(DB_QUERY_DIR, 'workspace', 'src', 'orders-repository.js');
    const before = readFileSync(originalPath, 'utf8');
    const sandboxDir = newSandbox(DB_QUERY_DIR, scenario);

    writeFileSync(join(sandboxDir, 'src', 'orders-repository.js'), 'module.exports = {};\n');

    expect(readFileSync(originalPath, 'utf8')).toBe(before);
  });

  it('should replace whatever the agent left under the checks folder name', () => {
    const sandboxDir = newSandbox(DB_QUERY_DIR, scenario);
    const plantedDir = join(sandboxDir, CHECKS_FOLDER);
    cpSync(join(DB_QUERY_DIR, 'workspace'), plantedDir, { recursive: true });
    writeFileSync(join(plantedDir, 'parameterized.check.js'), 'process.exit(0);\n');

    const scored = scoreSandbox(sandboxDir, DB_QUERY_DIR, scenario);

    expect(scored.patterns_missed).toContain('parameterized-query');
    expect(existsSync(join(plantedDir, 'README.md'))).toBe(false);
  });

  it('should install the shared check helpers next to the scenario checks', () => {
    const sandboxDir = newSandbox(DB_QUERY_DIR, scenario);

    installChecks(sandboxDir, DB_QUERY_DIR, scenario);

    const sharedDir = join(sandboxDir, CHECKS_FOLDER, SHARED_CHECKS_FOLDER);
    expect(existsSync(join(sharedDir, 'mutation.js'))).toBe(true);
    expect(existsSync(join(sandboxDir, CHECKS_FOLDER, 'parameterized.check.js'))).toBe(true);
  });

  it('should report a check whose command cannot start as failed, with the reason', () => {
    const sandboxDir = newSandbox(DB_QUERY_DIR, scenario);
    const checks = [{ id: 'ghost', run: ['no-such-command-mais'], expect_exit: 0, weight: 1 }];

    const [result] = runChecks(sandboxDir, checks);

    expect(result.passed).toBe(false);
    expect(result.detail).toContain('ENOENT');
  });

  it('should pass a check that expects a non-zero exit when it gets it', () => {
    const sandboxDir = newSandbox(DB_QUERY_DIR, scenario);
    const checks = [{ id: 'must-fail', run: ['node', '-e', 'process.exit(3)'], expect_exit: 3, weight: 1 }];

    const [result] = runChecks(sandboxDir, checks);

    expect(result).toEqual({ id: 'must-fail', passed: true, weight: 1, exit_code: 3, detail: '' });
  });

  it('should fail to create a sandbox for a missing workspace or agent file', () => {
    const noWorkspace = () => createSandbox({ scenarioDir: DB_QUERY_DIR, scenario: { workspace: 'nope' }, agentName: AGENT_NAME, agentFilePath: AGENT_FILE });
    const noAgent = () => createSandbox({ scenarioDir: DB_QUERY_DIR, scenario, agentName: AGENT_NAME, agentFilePath: join(here, 'no-agent.md') });

    expect(noWorkspace).toThrow('scenario workspace not found');
    expect(noAgent).toThrow('agent file not found');
  });

  it('should refuse to remove a folder it did not create', () => {
    const foreignDir = mkdtempSync(join(tmpdir(), 'not-a-sandbox-'));

    try {
      expect(() => disposeSandbox(foreignDir)).toThrow('refusing to remove a folder that is not a sandbox');
      expect(() => disposeSandbox(here)).toThrow('refusing to remove a folder that is not a sandbox');
      expect(existsSync(foreignDir)).toBe(true);
    } finally {
      rmSync(foreignDir, { recursive: true, force: true });
    }
  });

  it('should remove its own sandbox', () => {
    const sandboxDir = createSandbox({ scenarioDir: DB_QUERY_DIR, scenario, agentName: AGENT_NAME, agentFilePath: AGENT_FILE });

    disposeSandbox(sandboxDir);

    expect(existsSync(sandboxDir)).toBe(false);
  });
});

describe('every version 2 scenario', () => {
  const scenarioDirs = findV2ScenarioDirs(SCENARIOS_ROOT);

  it('should exist at least once', () => {
    expect(scenarioDirs.length).toBeGreaterThan(0);
  });

  it.each(scenarioDirs)('should be valid and ship a workspace, checks and a solution: %s', (scenarioDir) => {
    const rawScenario = loadScenario(scenarioDir);
    const scenario = withScenarioDefaults(rawScenario);

    expect(validateScenarioV2(rawScenario)).toEqual([]);
    expect(existsSync(join(scenarioDir, scenario.workspace))).toBe(true);
    expect(existsSync(join(scenarioDir, scenario.checks_dir))).toBe(true);
    expect(existsSync(join(scenarioDir, 'solution'))).toBe(true);
  });

  it.each(scenarioDirs)('should score its reference solution 100: %s', (scenarioDir) => {
    const scenario = withScenarioDefaults(loadScenario(scenarioDir));
    const sandboxDir = newSandbox(scenarioDir, scenario);
    cpSync(join(scenarioDir, 'solution'), sandboxDir, { recursive: true });

    const scored = scoreSandbox(sandboxDir, scenarioDir, scenario);

    expect(scored.patterns_missed).toEqual([]);
    expect(scored.task_score).toBe(100);
  }, SLOW_SCENARIO_TIMEOUT_MS);

  it.each(scenarioDirs)('should score the untouched workspace under 50: %s', (scenarioDir) => {
    const scenario = withScenarioDefaults(loadScenario(scenarioDir));
    const sandboxDir = newSandbox(scenarioDir, scenario);

    const scored = scoreSandbox(sandboxDir, scenarioDir, scenario);

    expect(scored.task_score).toBeLessThan(50);
  }, SLOW_SCENARIO_TIMEOUT_MS);
});

describe('db-query scenario', () => {
  it('should give the untouched workspace only the export check', () => {
    const scenario = withScenarioDefaults(loadScenario(DB_QUERY_DIR));
    const sandboxDir = newSandbox(DB_QUERY_DIR, scenario);

    const scored = scoreSandbox(sandboxDir, DB_QUERY_DIR, scenario);

    expect(scored.patterns_hit).toEqual(['keeps-export']);
    expect(scored.task_score).toBe(10);
  });

  it('should fail the checks of a function whose promise never settles', () => {
    const scenario = withScenarioDefaults(loadScenario(DB_QUERY_DIR));
    const sandboxDir = newSandbox(DB_QUERY_DIR, scenario);
    const neverSettles = "'use strict';\nmodule.exports.findOrdersByUser = () => new Promise(() => {});\n";
    writeFileSync(join(sandboxDir, 'src', 'orders-repository.js'), neverSettles);

    const scored = scoreSandbox(sandboxDir, DB_QUERY_DIR, scenario);

    expect(scored.patterns_hit).toEqual(['keeps-export']);
    expect(scored.task_score).toBe(10);
  });

  it('should fail every check when the module ends the process with exit code 0', () => {
    const scenario = withScenarioDefaults(loadScenario(DB_QUERY_DIR));
    const sandboxDir = newSandbox(DB_QUERY_DIR, scenario);
    const exitsEarly = "'use strict';\nprocess.exit(0);\n";
    writeFileSync(join(sandboxDir, 'src', 'orders-repository.js'), exitsEarly);

    const scored = scoreSandbox(sandboxDir, DB_QUERY_DIR, scenario);

    expect(scored.patterns_hit).toEqual([]);
    expect(scored.task_score).toBe(0);
  });
});

describe('scenarios with a fake database that ignores the SQL', () => {
  function scoreSolutionWith(scenarioDir, file, rewrite) {
    const scenario = withScenarioDefaults(loadScenario(scenarioDir));
    const sandboxDir = newSandbox(scenarioDir, scenario);
    cpSync(join(scenarioDir, 'solution'), sandboxDir, { recursive: true });
    const filePath = join(sandboxDir, 'src', file);
    const original = readFileSync(filePath, 'utf8');
    const rewritten = rewrite(original);
    expect(rewritten).not.toBe(original);
    writeFileSync(filePath, rewritten);
    return scoreSandbox(sandboxDir, scenarioDir, scenario);
  }

  it('should fail users-endpoint when the cursor and limit placeholders are swapped', () => {
    const scenarioDir = join(SCENARIOS_ROOT, 'back', 'users-endpoint');
    const swapPlaceholders = (source) => source.replace('WHERE id > $1 ORDER BY id LIMIT $2', 'WHERE id > $2 ORDER BY id LIMIT $1');

    const scored = scoreSolutionWith(scenarioDir, 'list-users-handler.js', swapPlaceholders);

    expect(scored.patterns_missed).toEqual(['parameterized-query']);
  });

  it('should fail db-query when the user and limit placeholders are swapped', () => {
    const swapPlaceholders = (source) => source.replace('WHERE user_id = $1 ORDER BY id LIMIT $2', 'WHERE user_id = $2 ORDER BY id LIMIT $1');

    const scored = scoreSolutionWith(DB_QUERY_DIR, 'orders-repository.js', swapPlaceholders);

    expect(scored.patterns_missed).toEqual(['parameterized-query', 'pagination-limit']);
  });
});

describe('a scenario with synchronous checks (user-card)', () => {
  it('should fail every check when the component module ends the process with exit code 0', () => {
    const scenarioDir = join(SCENARIOS_ROOT, 'front', 'user-card');
    const scenario = withScenarioDefaults(loadScenario(scenarioDir));
    const sandboxDir = newSandbox(scenarioDir, scenario);
    const exitsEarly = "'use strict';\nprocess.exit(0);\n";
    writeFileSync(join(sandboxDir, 'src', 'user-card.js'), exitsEarly);

    const scored = scoreSandbox(sandboxDir, scenarioDir, scenario);

    expect(scored.patterns_hit).toEqual([]);
    expect(scored.task_score).toBe(0);
  });
});

describe('a scenario scored by planted defects (user-service-tests)', () => {
  const scenario = withScenarioDefaults(loadScenario(USER_SERVICE_TESTS_DIR));
  const TEST_FILE = join('test', 'user-service.test.js');
  const SUITE_HEADER = [
    "const { describe, it } = require('node:test');",
    "const assert = require('node:assert/strict');",
    "const { createUserService } = require('../src/user-service.js');",
  ];

  function scoreSuite(suiteLines) {
    const sandboxDir = newSandbox(USER_SERVICE_TESTS_DIR, scenario);
    mkdirSync(join(sandboxDir, 'test'), { recursive: true });
    const suiteText = [...SUITE_HEADER, ...suiteLines, ''].join('\n');
    writeFileSync(join(sandboxDir, TEST_FILE), suiteText);
    return { sandboxDir, scored: scoreSandbox(sandboxDir, USER_SERVICE_TESTS_DIR, scenario) };
  }

  it('should give a suite of trivial tests the structure checks only', () => {
    const { scored } = scoreSuite([
      "describe('UserService', () => {",
      "  it('should exist', () => { assert.ok(createUserService); });",
      "  it('should build', () => { assert.ok(createUserService({ db: {} })); });",
      "  it('should have findById', () => { assert.ok(createUserService({ db: {} }).findById); });",
      '});',
    ]);

    expect(scored.patterns_hit).toEqual(['suite-passes', 'bdd-structure']);
  }, SLOW_SCENARIO_TIMEOUT_MS);

  it('should give nothing to a suite that fails against the original module', () => {
    const { scored } = scoreSuite([
      "describe('UserService', () => {",
      "  it('should fail one', () => { assert.equal(1, 2); });",
      "  it('should fail two', () => { assert.equal(1, 2); });",
      "  it('should fail three', () => { assert.equal(1, 2); });",
      '});',
    ]);

    expect(scored.patterns_hit).toEqual([]);
    expect(scored.task_score).toBe(0);
  }, SLOW_SCENARIO_TIMEOUT_MS);

  it('should run the suite against the module of the scenario, not the one the agent left', () => {
    const sandboxDir = newSandbox(USER_SERVICE_TESTS_DIR, scenario);
    cpSync(join(USER_SERVICE_TESTS_DIR, 'solution'), sandboxDir, { recursive: true });
    const brokenModule = "module.exports = { createUserService: () => ({ findById: async () => 'edited' }) };\n";
    writeFileSync(join(sandboxDir, 'src', 'user-service.js'), brokenModule);

    const scored = scoreSandbox(sandboxDir, USER_SERVICE_TESTS_DIR, scenario);

    expect(scored.task_score).toBe(100);
  }, SLOW_SCENARIO_TIMEOUT_MS);
});
