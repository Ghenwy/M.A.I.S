/**
 * Throwaway working folder for one run of a version 2 scenario.
 *
 * The agent works in a copy of the scenario workspace under the system temp
 * folder, never in the repository. Its definition comes with the rule files it
 * cites (`.claude/rules/<name>.md`), as in the repository. The checks are copied
 * in only after the agent has finished, so it can neither read nor edit them;
 * they come with the agent's final message and an untouched copy of the
 * workspace, so a check can score the report and what was changed.
 */

import { spawnSync } from 'child_process';
import { cpSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { basename, dirname, join, resolve } from 'path';
import { fileURLToPath } from 'url';

const SANDBOX_PREFIX = 'mais-rsi-';
export const CHECKS_FOLDER = '.rsi-checks';
export const SHARED_CHECKS_FOLDER = '_lib';
const SHARED_CHECKS_URL = new URL('./scenarios/_lib', import.meta.url);
const SHARED_CHECKS_SOURCE = fileURLToPath(SHARED_CHECKS_URL);
const RULES_URL = new URL('../.claude/rules', import.meta.url);
const RULES_SOURCE = fileURLToPath(RULES_URL);
export const ORIGINAL_WORKSPACE_FOLDER = '_original';
export const REPORT_FILE = 'agent-report.md';
const CITED_RULE_PATTERN = /\.claude\/rules\/([A-Za-z0-9_-]+\.md)/g;
const CHECK_TIMEOUT_MS = 60_000;
const MAX_DETAIL_CHARS = 200;

/**
 * Rule files an agent definition cites by path, each name once, in order.
 *
 * @param {string} definitionText
 * @returns {string[]} File names such as `backend.md`.
 */
export function citedRuleFiles(definitionText) {
  const matches = definitionText.matchAll(CITED_RULE_PATTERN);
  const names = [...matches].map((match) => match[1]);
  return [...new Set(names)];
}

function copyCitedRules(agentFilePath, sandboxDir, rulesSource) {
  const definitionText = readFileSync(agentFilePath, 'utf8');
  const ruleNames = citedRuleFiles(definitionText);
  const rulesTarget = join(sandboxDir, '.claude', 'rules');
  for (const ruleName of ruleNames) {
    const rulePath = join(rulesSource, ruleName);
    if (!existsSync(rulePath)) {
      throw new Error(`rule file cited by the agent not found: ${rulePath}`);
    }
    mkdirSync(rulesTarget, { recursive: true });
    copyFileSync(rulePath, join(rulesTarget, ruleName));
  }
}

/**
 * @param {{scenarioDir: string, scenario: {workspace: string}, agentName: string, agentFilePath: string, tmpRoot?: string, rulesSource?: string}} input
 *   agentFilePath is the agent definition to measure: the original or a candidate.
 *   rulesSource is the folder the cited rule files come from (the repository's by default).
 * @returns {string} Absolute path of the new sandbox.
 */
export function createSandbox({ scenarioDir, scenario, agentName, agentFilePath, tmpRoot = tmpdir(), rulesSource = RULES_SOURCE }) {
  const workspaceDir = resolve(scenarioDir, scenario.workspace);
  if (!existsSync(workspaceDir)) {
    throw new Error(`scenario workspace not found: ${workspaceDir}`);
  }
  if (!existsSync(agentFilePath)) {
    throw new Error(`agent file not found: ${agentFilePath}`);
  }
  const sandboxPrefix = join(tmpRoot, SANDBOX_PREFIX);
  const sandboxDir = mkdtempSync(sandboxPrefix);
  cpSync(workspaceDir, sandboxDir, { recursive: true });

  const agentsDir = join(sandboxDir, '.claude', 'agents');
  mkdirSync(agentsDir, { recursive: true });
  const agentCopyPath = join(agentsDir, `${agentName}.md`);
  copyFileSync(agentFilePath, agentCopyPath);
  try {
    copyCitedRules(agentFilePath, sandboxDir, rulesSource);
  } catch (error) {
    rmSync(sandboxDir, { recursive: true, force: true });
    throw error;
  }
  return sandboxDir;
}

/**
 * Copy the scenario checks into the sandbox (after the agent has finished),
 * together with the helpers that scenarios share (scenarios/_lib), an untouched
 * copy of the workspace (`_original/`) and the agent's final message
 * (`agent-report.md`, empty when there was none).
 *
 * @param {string} sandboxDir
 * @param {string} scenarioDir
 * @param {{checks_dir: string, workspace: string}} scenario
 * @param {{report?: string, sharedChecksDir?: string}} [options] sharedChecksDir is injected in tests.
 */
export function installChecks(sandboxDir, scenarioDir, scenario, options = {}) {
  const { report = '', sharedChecksDir = SHARED_CHECKS_SOURCE } = options;
  const checksSource = resolve(scenarioDir, scenario.checks_dir);
  if (!existsSync(checksSource)) return;
  const checksTarget = join(sandboxDir, CHECKS_FOLDER);
  // Whatever the agent left under that name is not a check.
  rmSync(checksTarget, { recursive: true, force: true });
  cpSync(checksSource, checksTarget, { recursive: true });
  const workspaceDir = resolve(scenarioDir, scenario.workspace);
  const originalTarget = join(checksTarget, ORIGINAL_WORKSPACE_FOLDER);
  cpSync(workspaceDir, originalTarget, { recursive: true });
  const reportPath = join(checksTarget, REPORT_FILE);
  writeFileSync(reportPath, report);
  if (!existsSync(sharedChecksDir)) return;
  const sharedTarget = join(checksTarget, SHARED_CHECKS_FOLDER);
  cpSync(sharedChecksDir, sharedTarget, { recursive: true });
}

function describeCheckFailure(spawnResult, expectedExit) {
  if (spawnResult.error) {
    const timedOut = spawnResult.error.code === 'ETIMEDOUT';
    return timedOut ? `timed out after ${CHECK_TIMEOUT_MS}ms` : spawnResult.error.message;
  }
  const output = (spawnResult.stderr || spawnResult.stdout || '').trim();
  const firstLine = output.split('\n')[0] || '';
  const detail = firstLine.slice(0, MAX_DETAIL_CHARS);
  const exitNote = `exit ${spawnResult.status}, expected ${expectedExit}`;
  return detail ? `${exitNote}: ${detail}` : exitNote;
}

/**
 * Run every check command inside the sandbox (argv arrays, never a shell).
 *
 * @param {string} sandboxDir
 * @param {Array<{id: string, run: string[], expect_exit: number, weight: number}>} checks
 * @param {typeof spawnSync} [spawnSyncImpl] Injected in tests.
 * @returns {Array<{id: string, passed: boolean, weight: number, exit_code: number|null, detail: string}>}
 */
export function runChecks(sandboxDir, checks, spawnSyncImpl = spawnSync) {
  const checkEnv = { PATH: process.env.PATH ?? '' };
  return checks.map((check) => {
    const [command, ...commandArgs] = check.run;
    const spawnResult = spawnSyncImpl(command, commandArgs, {
      cwd: sandboxDir,
      env: checkEnv,
      encoding: 'utf8',
      timeout: CHECK_TIMEOUT_MS,
      shell: false,
    });
    const passed = !spawnResult.error && spawnResult.status === check.expect_exit;
    const detail = passed ? '' : describeCheckFailure(spawnResult, check.expect_exit);
    return { id: check.id, passed, weight: check.weight, exit_code: spawnResult.status ?? null, detail };
  });
}

/**
 * Remove a sandbox. Refuses anything that createSandbox did not make.
 *
 * @param {string} sandboxDir
 * @param {string} [tmpRoot]
 */
export function disposeSandbox(sandboxDir, tmpRoot = tmpdir()) {
  const insideTmpRoot = resolve(dirname(sandboxDir)) === resolve(tmpRoot);
  const ownName = basename(sandboxDir).startsWith(SANDBOX_PREFIX);
  if (!insideTmpRoot || !ownName) {
    throw new Error(`refusing to remove a folder that is not a sandbox: ${sandboxDir}`);
  }
  rmSync(sandboxDir, { recursive: true, force: true });
}
