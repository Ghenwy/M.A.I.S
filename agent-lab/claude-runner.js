/**
 * Single adapter for the `claude` CLI.
 *
 * Every agent-lab call to the model goes through here, so the arguments, the
 * spending cap and the reading of the result live in one place.
 *
 * The exit code is not a reliable failure signal: with `--output-format json`
 * the CLI exits 0 on an authentication failure and reports it in the result
 * message (`is_error: true`). The result message is what decides.
 */

import { spawn, spawnSync } from 'child_process';

export const DEFAULT_TIMEOUT_MS = 90_000;
export const BUDGET_ENV = 'AGENT_LAB_MAX_BUDGET_USD';
const MAX_BUFFER_BYTES = 16 * 1024 * 1024;
const MAX_DETAIL_CHARS = 200;
const RESULT_TYPE = 'result';

/**
 * Spending cap per run, read from AGENT_LAB_MAX_BUDGET_USD.
 *
 * @param {NodeJS.ProcessEnv} [env]
 * @returns {number|null} The cap in USD, or null when none is configured.
 * @throws {Error} When the variable is set to something that is not a positive number.
 */
export function resolveBudgetUsd(env = process.env) {
  const raw = env[BUDGET_ENV];
  if (raw === undefined || raw === '') return null;
  const amount = Number(raw);
  const valid = Number.isFinite(amount) && amount > 0;
  if (!valid) {
    throw new Error(`${BUDGET_ENV} must be a positive number, got "${raw}"`);
  }
  return amount;
}

function listFlag(flag, values) {
  if (!values || values.length === 0) return [];
  const joined = values.join(',');
  return [flag, joined];
}

function valueFlag(flag, value) {
  if (value === null || value === undefined || value === '') return [];
  const text = String(value);
  return [flag, text];
}

/**
 * @param {{prompt: string, outputFormat?: 'json'|'stream-json', allowedTools?: string[], maxBudgetUsd?: number|null, agent?: string|null, permissionMode?: string|null, tools?: string[]|null, settingSources?: string[]|null, strictMcpConfig?: boolean, settings?: object|null, permissionPrompts?: string|null}} options
 *   agent runs the session as that agent definition (its own tools and model);
 *   permissionMode is passed to --permission-mode; tools limits the built-in tools
 *   that exist in the session (allowedTools only skips their prompts); settingSources limits the
 *   settings, CLAUDE.md files, rules, hooks and agents the CLI loads (user,
 *   project, local); strictMcpConfig connects no MCP server, since none is passed;
 *   settings is passed as --settings JSON; permissionPrompts 'none' denies, instead
 *   of waiting on, anything that would ask a person.
 * @returns {string[]} Arguments for the claude CLI (print mode).
 */
export function buildClaudeArgs({ prompt, outputFormat = 'json', allowedTools = [], maxBudgetUsd = null, agent = null, permissionMode = null, tools = null, settingSources = null, strictMcpConfig = false, settings = null, permissionPrompts = null }) {
  // The CLI only streams json in print mode together with --verbose.
  const verbose = outputFormat === 'stream-json' ? ['--verbose'] : [];
  const strictMcp = strictMcpConfig ? ['--strict-mcp-config'] : [];
  const settingsJson = settings ? JSON.stringify(settings) : null;
  return [
    '-p', prompt,
    ...listFlag('--tools', tools),
    ...listFlag('--allowed-tools', allowedTools),
    '--output-format', outputFormat,
    ...verbose,
    ...valueFlag('--max-budget-usd', maxBudgetUsd),
    ...valueFlag('--agent', agent),
    ...valueFlag('--permission-mode', permissionMode),
    ...listFlag('--setting-sources', settingSources),
    ...strictMcp,
    ...valueFlag('--settings', settingsJson),
    ...valueFlag('--permission-prompts', permissionPrompts),
  ];
}

function numberOrNull(value) {
  return typeof value === 'number' ? value : null;
}

function shorten(text) {
  const trimmed = String(text ?? '').trim();
  return trimmed.slice(0, MAX_DETAIL_CHARS);
}

function failedOutcome(failure, extra = {}) {
  return {
    ok: false,
    output: '',
    failure,
    cost_usd: extra.cost_usd ?? null,
    num_turns: extra.num_turns ?? null,
  };
}

/**
 * Read a result message of the CLI (the single object of `--output-format json`,
 * or the last line of `stream-json`).
 *
 * @param {object} message
 * @returns {{ok: boolean, output: string, failure: string|null, cost_usd: number|null, num_turns: number|null}}
 */
export function normalizeClaudeResult(message) {
  const usage = {
    cost_usd: numberOrNull(message.total_cost_usd),
    num_turns: numberOrNull(message.num_turns),
  };
  const subtype = typeof message.subtype === 'string' ? message.subtype : '';
  const errored = message.is_error === true || subtype.startsWith('error');
  const resultText = typeof message.result === 'string' ? message.result : '';

  if (errored) {
    const reason = message.terminal_reason || subtype || 'unknown';
    const detail = shorten(resultText);
    const failure = detail
      ? `claude reported an error (${reason}): ${detail}`
      : `claude reported an error (${reason})`;
    return failedOutcome(failure, usage);
  }

  if (resultText.trim() === '') {
    return failedOutcome('claude returned an empty result', usage);
  }

  return { ok: true, output: resultText, failure: null, ...usage };
}

function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function findResultMessage(parsed) {
  if (Array.isArray(parsed)) {
    const results = parsed.filter((entry) => entry?.type === RESULT_TYPE);
    return results.at(-1) ?? null;
  }
  if (parsed?.type === RESULT_TYPE) return parsed;
  return null;
}

/**
 * Read the stdout of `claude -p --output-format json`.
 *
 * @param {string} stdout
 * @returns {{ok: boolean, output: string, failure: string|null, cost_usd: number|null, num_turns: number|null}|null}
 *   null when stdout holds no result message at all.
 */
export function parseClaudeJsonOutput(stdout) {
  const parsed = parseJson(stdout);
  const message = findResultMessage(parsed);
  if (message === null) return null;
  return normalizeClaudeResult(message);
}

function describeExit(exitCode, stdout, stderr) {
  const detail = shorten(stderr) || shorten(stdout);
  return detail
    ? `claude exited with status ${exitCode}: ${detail}`
    : `claude exited with status ${exitCode}`;
}

function classifyProcess(spawnResult, timeoutMs) {
  const stdout = spawnResult.stdout || '';
  const stderr = spawnResult.stderr || '';

  if (spawnResult.error) {
    const timedOut = spawnResult.error.code === 'ETIMEDOUT';
    const failure = timedOut ? `timed out after ${timeoutMs}ms` : spawnResult.error.message;
    const exitCode = spawnResult.status ?? 1;
    return { exitCode, outcome: failedOutcome(failure) };
  }

  const exitCode = spawnResult.status ?? 0;
  const reported = parseClaudeJsonOutput(stdout);

  if (exitCode !== 0) {
    // Prefer what the CLI said about its own failure over the bare status.
    const failure = reported?.failure ?? describeExit(exitCode, stdout, stderr);
    return { exitCode, outcome: failedOutcome(failure, reported ?? {}) };
  }

  if (reported === null) {
    const failure = stdout.trim() === ''
      ? 'claude returned empty output'
      : 'claude did not return a JSON result';
    return { exitCode, outcome: failedOutcome(failure) };
  }

  return { exitCode, outcome: reported };
}

/**
 * Run one prompt to completion and read its result message.
 *
 * @param {{claudeBin: string, prompt: string, cwd: string, env: NodeJS.ProcessEnv, timeoutMs?: number, allowedTools?: string[], maxBudgetUsd?: number|null, agent?: string|null, permissionMode?: string|null, tools?: string[]|null, settingSources?: string[]|null, strictMcpConfig?: boolean, settings?: object|null, permissionPrompts?: string|null}} options
 * @param {typeof spawnSync} [spawnSyncImpl] Injected in tests.
 * @returns {{ok: boolean, output: string, failure: string|null, cost_usd: number|null, num_turns: number|null, exit_code: number, elapsed_ms: number}}
 */
export function runClaudeJson(options, spawnSyncImpl = spawnSync) {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const args = buildClaudeArgs({
    prompt: options.prompt,
    outputFormat: 'json',
    allowedTools: options.allowedTools,
    maxBudgetUsd: options.maxBudgetUsd ?? null,
    agent: options.agent ?? null,
    permissionMode: options.permissionMode ?? null,
    tools: options.tools ?? null,
    settingSources: options.settingSources ?? null,
    strictMcpConfig: options.strictMcpConfig ?? false,
    settings: options.settings ?? null,
    permissionPrompts: options.permissionPrompts ?? null,
  });

  const startedAt = Date.now();
  const spawnResult = spawnSyncImpl(options.claudeBin, args, {
    encoding: 'utf8',
    timeout: timeoutMs,
    cwd: options.cwd,
    env: options.env,
    maxBuffer: MAX_BUFFER_BYTES,
  });
  const elapsedMs = Date.now() - startedAt;

  const { exitCode, outcome } = classifyProcess(spawnResult, timeoutMs);
  return { ...outcome, exit_code: exitCode, elapsed_ms: elapsedMs };
}

/**
 * Start a streaming run (`stream-json`) whose output is relayed live.
 *
 * @param {{claudeBin: string, prompt: string, cwd: string, env: NodeJS.ProcessEnv, allowedTools?: string[], maxBudgetUsd?: number|null}} options
 * @param {typeof spawn} [spawnImpl] Injected in tests.
 * @returns {import('child_process').ChildProcess}
 */
export function spawnClaudeStream(options, spawnImpl = spawn) {
  const args = buildClaudeArgs({
    prompt: options.prompt,
    outputFormat: 'stream-json',
    allowedTools: options.allowedTools,
    maxBudgetUsd: options.maxBudgetUsd ?? null,
  });
  return spawnImpl(options.claudeBin, args, {
    cwd: options.cwd,
    env: options.env,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

/**
 * Wait for a streaming run and report how it ended.
 * Never rejects: a run that could not start is a failed outcome, not an exception.
 *
 * @param {import('child_process').ChildProcess} child
 * @returns {Promise<{ok: boolean, output: string, failure: string|null, cost_usd: number|null, num_turns: number|null, exit_code: number}>}
 */
export function collectStreamResult(child) {
  return new Promise((resolveOutcome) => {
    let buffer = '';
    let lastResult = null;
    let settled = false;

    const readLine = (line) => {
      const parsed = parseJson(line);
      if (parsed?.type === RESULT_TYPE) lastResult = parsed;
    };

    const settle = (outcome, exitCode) => {
      if (settled) return;
      settled = true;
      resolveOutcome({ ...outcome, exit_code: exitCode });
    };

    child.stdout.on('data', (chunk) => {
      buffer += chunk.toString();
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      lines.forEach(readLine);
    });

    child.on('error', (error) => {
      const outcome = failedOutcome(`claude could not start: ${error.message}`);
      settle(outcome, 127);
    });

    child.on('close', (code) => {
      readLine(buffer);
      const exitCode = code ?? 0;
      if (lastResult === null) {
        const outcome = failedOutcome(`claude exited with status ${exitCode} without a result`);
        settle(outcome, exitCode);
        return;
      }
      const outcome = normalizeClaudeResult(lastResult);
      settle(outcome, exitCode);
    });
  });
}
