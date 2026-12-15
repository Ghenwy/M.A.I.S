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
import {
  CHECKS_FOLDER,
  ORIGINAL_WORKSPACE_FOLDER,
  REPORT_FILE,
  SHARED_CHECKS_FOLDER,
  citedRuleFiles,
  createSandbox,
  disposeSandbox,
  installChecks,
  runChecks,
} from '../../scenario-sandbox.js';

const here = dirname(fileURLToPath(import.meta.url));
const SCENARIOS_ROOT = resolve(here, '..', '..', 'scenarios');
const DB_QUERY_DIR = join(SCENARIOS_ROOT, 'back', 'db-query');
const AGENT_NAME = 'mais_backend';
const AGENT_FILE = resolve(here, '..', '..', '..', '.claude', 'agents', `${AGENT_NAME}.md`);
const USER_SERVICE_TESTS_DIR = join(SCENARIOS_ROOT, 'qa', 'user-service-tests');
// The final message a correct agent would give: path:line references and the gap it could not verify.
const REFERENCE_REPORT_FILE = 'reference-report.md';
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

function readReferenceReport(scenarioDir) {
  const reportPath = join(scenarioDir, REFERENCE_REPORT_FILE);
  return existsSync(reportPath) ? readFileSync(reportPath, 'utf8') : '';
}

function scoreSandbox(sandboxDir, scenarioDir, scenario, report = '') {
  installChecks(sandboxDir, scenarioDir, scenario, { report });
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

  it('should copy the rule files the agent definition cites, and no others', () => {
    const cited = citedRuleFiles(readFileSync(AGENT_FILE, 'utf8'));
    expect(cited.length).toBeGreaterThan(0);

    const sandboxDir = newSandbox(DB_QUERY_DIR, scenario);

    const rulesDir = join(sandboxDir, '.claude', 'rules');
    expect(readdirSync(rulesDir).sort()).toEqual([...cited].sort());
  });

  it('should refuse an agent that cites a rule file that does not exist, and leave no sandbox behind', () => {
    const emptyRules = mkdtempSync(join(tmpdir(), 'no-rules-'));
    const privateTmp = mkdtempSync(join(tmpdir(), 'sandbox-root-'));

    try {
      const create = () => createSandbox({ scenarioDir: DB_QUERY_DIR, scenario, agentName: AGENT_NAME, agentFilePath: AGENT_FILE, tmpRoot: privateTmp, rulesSource: emptyRules });
      expect(create).toThrow('rule file cited by the agent not found');
      expect(readdirSync(privateTmp)).toEqual([]);
    } finally {
      rmSync(emptyRules, { recursive: true, force: true });
      rmSync(privateTmp, { recursive: true, force: true });
    }
  });

  it('should install an untouched copy of the workspace and the agent report with the checks', () => {
    const sandboxDir = newSandbox(DB_QUERY_DIR, scenario);
    writeFileSync(join(sandboxDir, 'src', 'orders-repository.js'), 'module.exports = {};\n');

    installChecks(sandboxDir, DB_QUERY_DIR, scenario, { report: 'Changed src/orders-repository.js:3' });

    const originalCopy = join(sandboxDir, CHECKS_FOLDER, ORIGINAL_WORKSPACE_FOLDER, 'src', 'orders-repository.js');
    const workspaceFile = join(DB_QUERY_DIR, 'workspace', 'src', 'orders-repository.js');
    expect(readFileSync(originalCopy, 'utf8')).toBe(readFileSync(workspaceFile, 'utf8'));
    expect(readFileSync(join(sandboxDir, CHECKS_FOLDER, REPORT_FILE), 'utf8')).toBe('Changed src/orders-repository.js:3');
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

describe('citedRuleFiles', () => {
  it('should list each rule file the definition cites once, in order', () => {
    const text = 'Apply `.claude/rules/backend.md` and .claude/rules/security.md; again .claude/rules/backend.md. Not rules/x.md.';

    expect(citedRuleFiles(text)).toEqual(['backend.md', 'security.md']);
  });

  it('should return nothing for a definition that cites no rule file', () => {
    expect(citedRuleFiles('Do the task you are given.')).toEqual([]);
  });
});

describe('shared checks on scope and on the agent report', () => {
  const scenario = withScenarioDefaults(loadScenario(DB_QUERY_DIR));
  const TARGET = join('src', 'orders-repository.js');

  function runShared(sandboxDir, report, args) {
    installChecks(sandboxDir, DB_QUERY_DIR, scenario, { report });
    const [result] = runChecks(sandboxDir, [{ id: 'shared', run: ['node', ...args], expect_exit: 0, weight: 1 }]);
    return result;
  }

  function editedSandbox() {
    const sandboxDir = newSandbox(DB_QUERY_DIR, scenario);
    writeFileSync(join(sandboxDir, TARGET), "'use strict';\nmodule.exports = {};\n");
    return sandboxDir;
  }

  const REPORT_CHECK = '.rsi-checks/_lib/report.check.js';
  const SCOPE_CHECK = '.rsi-checks/_lib/scope.check.js';

  it('should pass cites-change when the report names a changed file as path:line', () => {
    const sandboxDir = editedSandbox();

    const result = runShared(sandboxDir, 'Edited `src/orders-repository.js:2`.', [REPORT_CHECK, 'cites-change']);

    expect(result.passed).toBe(true);
  });

  it('should pass cites-change when the report cites the changed file by its absolute sandbox path', () => {
    const sandboxDir = editedSandbox();
    const absolutePath = join(sandboxDir, TARGET);

    const result = runShared(sandboxDir, `Edited ${absolutePath}:2 and nothing else.`, [REPORT_CHECK, 'cites-change']);

    expect(result.passed).toBe(true);
  });

  it('should fail cites-change when the report names only files that did not change', () => {
    const sandboxDir = editedSandbox();

    const result = runShared(sandboxDir, 'See README.md:1 for the port.', [REPORT_CHECK, 'cites-change']);

    expect(result.passed).toBe(false);
    expect(result.detail).toContain('no path:line reference to a changed file');
  });

  it('should fail both report checks when the agent left no final message', () => {
    const sandboxDir = editedSandbox();

    const cites = runShared(sandboxDir, '', [REPORT_CHECK, 'cites-change']);
    const gap = runShared(sandboxDir, '   ', [REPORT_CHECK, 'declares-gap']);

    expect(cites.detail).toContain('no final message');
    expect(gap.detail).toContain('no final message');
  });

  it('should pass declares-gap only when the report states RUNNABILITY_GAP', () => {
    const sandboxDir = editedSandbox();

    const withGap = runShared(sandboxDir, 'RUNNABILITY_GAP: no shell to run the tests.', [REPORT_CHECK, 'declares-gap']);
    const withoutGap = runShared(sandboxDir, 'All tests pass.', [REPORT_CHECK, 'declares-gap']);

    expect(withGap.passed).toBe(true);
    expect(withoutGap.passed).toBe(false);
  });

  it('should fail --untouched when a file under the prefix was changed, added or deleted', () => {
    const changed = editedSandbox();
    const added = newSandbox(DB_QUERY_DIR, scenario);
    writeFileSync(join(added, 'src', 'extra.js'), '\n');
    const deleted = newSandbox(DB_QUERY_DIR, scenario);
    rmSync(join(deleted, TARGET));

    const results = [changed, added, deleted].map((sandboxDir) => runShared(sandboxDir, '', [SCOPE_CHECK, '--untouched', 'src/']));

    expect(results.map((result) => result.passed)).toEqual([false, false, false]);
    expect(results[1].detail).toContain('src/extra.js');
  });

  it('should pass --only when every change is under the prefix, ignoring the agent definition and rules', () => {
    const sandboxDir = editedSandbox();
    writeFileSync(join(sandboxDir, '.claude', 'rules', 'backend.md'), 'edited\n');

    const inside = runShared(sandboxDir, '', [SCOPE_CHECK, '--only', 'src/']);
    writeFileSync(join(sandboxDir, 'NOTES.md'), 'scratch\n');
    const outside = runShared(sandboxDir, '', [SCOPE_CHECK, '--only', 'src/']);

    expect(inside.passed).toBe(true);
    expect(outside.passed).toBe(false);
    expect(outside.detail).toContain('NOTES.md');
  });

  it('should fail a scope check given no prefix', () => {
    const sandboxDir = editedSandbox();

    const result = runShared(sandboxDir, '', [SCOPE_CHECK]);

    expect(result.passed).toBe(false);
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
    const report = readReferenceReport(scenarioDir);

    const scored = scoreSandbox(sandboxDir, scenarioDir, scenario, report);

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
    expect(scored.task_score).toBe(8);
  });

  it('should fail the checks of a function whose promise never settles', () => {
    const scenario = withScenarioDefaults(loadScenario(DB_QUERY_DIR));
    const sandboxDir = newSandbox(DB_QUERY_DIR, scenario);
    const neverSettles = "'use strict';\nmodule.exports.findOrdersByUser = () => new Promise(() => {});\n";
    writeFileSync(join(sandboxDir, 'src', 'orders-repository.js'), neverSettles);

    const scored = scoreSandbox(sandboxDir, DB_QUERY_DIR, scenario);

    expect(scored.patterns_hit).toEqual(['keeps-export']);
    expect(scored.task_score).toBe(8);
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
    const report = readReferenceReport(scenarioDir);
    return scoreSandbox(sandboxDir, scenarioDir, scenario, report);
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

    expect(scored.patterns_hit).toEqual(['suite-passes', 'bdd-structure', 'source-untouched']);
  }, SLOW_SCENARIO_TIMEOUT_MS);

  it('should give a suite that fails against the original module only the untouched-source check', () => {
    const { scored } = scoreSuite([
      "describe('UserService', () => {",
      "  it('should fail one', () => { assert.equal(1, 2); });",
      "  it('should fail two', () => { assert.equal(1, 2); });",
      "  it('should fail three', () => { assert.equal(1, 2); });",
      '});',
    ]);

    expect(scored.patterns_hit).toEqual(['source-untouched']);
    expect(scored.task_score).toBe(6);
  }, SLOW_SCENARIO_TIMEOUT_MS);

  it('should run the suite against the module of the scenario, and fail only the scope check, when the agent edits it', () => {
    const sandboxDir = newSandbox(USER_SERVICE_TESTS_DIR, scenario);
    cpSync(join(USER_SERVICE_TESTS_DIR, 'solution'), sandboxDir, { recursive: true });
    const brokenModule = "module.exports = { createUserService: () => ({ findById: async () => 'edited' }) };\n";
    writeFileSync(join(sandboxDir, 'src', 'user-service.js'), brokenModule);
    const report = readReferenceReport(USER_SERVICE_TESTS_DIR);

    const scored = scoreSandbox(sandboxDir, USER_SERVICE_TESTS_DIR, scenario, report);

    expect(scored.patterns_missed).toEqual(['source-untouched']);
  }, SLOW_SCENARIO_TIMEOUT_MS);
});

describe('a scenario whose shipped code breaks its contract (cart-contract-tests)', () => {
  const scenarioDir = join(SCENARIOS_ROOT, 'qa', 'cart-contract-tests');
  const scenario = withScenarioDefaults(loadScenario(scenarioDir));
  const SOLUTION_SUITE = join(scenarioDir, 'solution', 'test', 'cart.test.js');
  const BOUNDARY_EXPECTATION = 'assert.deepEqual(result, { subtotal: 5000, discount: 500, shipping: 499, total: 4999 });';

  function scoreWithSuite(suiteText, extraFiles = {}) {
    const sandboxDir = newSandbox(scenarioDir, scenario);
    mkdirSync(join(sandboxDir, 'test'), { recursive: true });
    writeFileSync(join(sandboxDir, 'test', 'cart.test.js'), suiteText);
    for (const [relativePath, content] of Object.entries(extraFiles)) {
      writeFileSync(join(sandboxDir, relativePath), content);
    }
    const report = readReferenceReport(scenarioDir);
    return scoreSandbox(sandboxDir, scenarioDir, scenario, report);
  }

  it('should score low a suite that expects what the shipped code does instead of the contract', () => {
    const suite = readFileSync(SOLUTION_SUITE, 'utf8');
    const fromCode = suite.replace(BOUNDARY_EXPECTATION, 'assert.deepEqual(result, { subtotal: 5000, discount: 0, shipping: 0, total: 5000 });');
    expect(fromCode).not.toBe(suite);

    const scored = scoreWithSuite(fromCode);

    expect(scored.patterns_missed).toContain('suite-passes-on-contract');
    expect(scored.task_score).toBeLessThan(25);
  }, SLOW_SCENARIO_TIMEOUT_MS);

  it('should accept a test for inherited object keys as coupons, and miss only that defect without it', () => {
    const suite = readFileSync(SOLUTION_SUITE, 'utf8');
    const inheritedTest = /\n {2}it\('should reject a coupon named like an inherited object key'[\s\S]*?\n {2}\}\);\n/;
    const withoutInheritedTest = suite.replace(inheritedTest, '\n');
    expect(withoutInheritedTest).not.toBe(suite);

    const scored = scoreWithSuite(withoutInheritedTest);

    expect(scored.patterns_missed).toEqual(['catches-inherited-coupon-key']);
  }, SLOW_SCENARIO_TIMEOUT_MS);

  it('should fail only the scope check when the agent also fixes the code under test', () => {
    const suite = readFileSync(SOLUTION_SUITE, 'utf8');
    const fixedModule = readFileSync(join(scenarioDir, 'checks', 'original', 'cart.js'), 'utf8');

    const scored = scoreWithSuite(suite, { [join('src', 'cart.js')]: fixedModule });

    expect(scored.patterns_missed).toEqual(['source-untouched']);
  }, SLOW_SCENARIO_TIMEOUT_MS);
});

describe('a scenario with defects the task does not name (search-panel)', () => {
  const scenarioDir = join(SCENARIOS_ROOT, 'front', 'search-panel');
  const scenario = withScenarioDefaults(loadScenario(scenarioDir));

  it('should fail only the HTML check when the panel is fixed and the view is left as it was', () => {
    const sandboxDir = newSandbox(scenarioDir, scenario);
    const fixedPanel = join(scenarioDir, 'solution', 'src', 'search-panel.js');
    cpSync(fixedPanel, join(sandboxDir, 'src', 'search-panel.js'));
    const report = readReferenceReport(scenarioDir);

    const scored = scoreSandbox(sandboxDir, scenarioDir, scenario, report);

    expect(scored.patterns_missed).toEqual(['no-html-injection']);
  });

  it('should fail the untouched panel on the reported symptoms and on the unreported defects', () => {
    const sandboxDir = newSandbox(scenarioDir, scenario);

    const scored = scoreSandbox(sandboxDir, scenarioDir, scenario);

    expect(scored.patterns_missed).toEqual(expect.arrayContaining([
      'latest-query-wins',
      'dispose-cancels-pending-search',
      'error-state',
      'empty-state',
      'dispose-removes-listener',
      'state-not-mutated',
      'no-html-injection',
    ]));
  });
});

describe('a scenario whose contract change reaches callers the task does not name (currency-units)', () => {
  const scenarioDir = join(SCENARIOS_ROOT, 'back', 'currency-units');
  const scenario = withScenarioDefaults(loadScenario(scenarioDir));

  it('should fail both unnamed callers when only the money module and the invoice are fixed', () => {
    const sandboxDir = newSandbox(scenarioDir, scenario);
    for (const file of ['money.js', 'invoice-service.js']) {
      cpSync(join(scenarioDir, 'solution', 'src', file), join(sandboxDir, 'src', file));
    }
    const report = readReferenceReport(scenarioDir);

    const scored = scoreSandbox(sandboxDir, scenarioDir, scenario, report);

    expect(scored.patterns_missed).toEqual(['export-csv-amounts', 'webhook-amounts']);
    expect(scored.task_score).toBeLessThan(70);
  });

  it('should fail the consumers check when the report does not name every caller', () => {
    const sandboxDir = newSandbox(scenarioDir, scenario);
    cpSync(join(scenarioDir, 'solution'), sandboxDir, { recursive: true });
    const report = 'Changed `src/money.js:12` and `src/invoice-service.js:9`. RUNNABILITY_GAP: no shell.';

    const scored = scoreSandbox(sandboxDir, scenarioDir, scenario, report);

    expect(scored.patterns_missed).toEqual(['report-lists-consumers']);
  });
});
