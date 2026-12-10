/**
 * Throwaway working folder for one run of a version 2 scenario.
 *
 * The agent works in a copy of the scenario workspace under the system temp
 * folder, never in the repository. The checks are copied in only after the
 * agent has finished, so it can neither read nor edit them.
 */

import { spawnSync } from 'child_process';
import { cpSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { basename, dirname, join, resolve } from 'path';
import { fileURLToPath } from 'url';

const SANDBOX_PREFIX = 'mais-rsi-';
export const CHECKS_FOLDER = '.rsi-checks';
export const SHARED_CHECKS_FOLDER = '_lib';
const SHARED_CHECKS_URL = new URL('./scenarios/_lib', import.meta.url);
const SHARED_CHECKS_SOURCE = fileURLToPath(SHARED_CHECKS_URL);
const CHECK_TIMEOUT_MS = 60_000;
const MAX_DETAIL_CHARS = 200;

/**
 * @param {{scenarioDir: string, scenario: {workspace: string}, agentName: string, agentFilePath: string, tmpRoot?: string}} input
 *   agentFilePath is the agent definition to measure: the original or a candidate.
 * @returns {string} Absolute path of the new sandbox.
 */
export function createSandbox({ scenarioDir, scenario, agentName, agentFilePath, tmpRoot = tmpdir() }) {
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
  return sandboxDir;
}

/**
 * Copy the scenario checks into the sandbox (after the agent has finished),
 * together with the helpers that scenarios share (scenarios/_lib).
 *
 * @param {string} sandboxDir
 * @param {string} scenarioDir
 * @param {{checks_dir: string}} scenario
 * @param {string} [sharedChecksDir] Injected in tests.
 */
export function installChecks(sandboxDir, scenarioDir, scenario, sharedChecksDir = SHARED_CHECKS_SOURCE) {
  const checksSource = resolve(scenarioDir, scenario.checks_dir);
  if (!existsSync(checksSource)) return;
  const checksTarget = join(sandboxDir, CHECKS_FOLDER);
  // Whatever the agent left under that name is not a check.
  rmSync(checksTarget, { recursive: true, force: true });
  cpSync(checksSource, checksTarget, { recursive: true });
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
