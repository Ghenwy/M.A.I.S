/**
 * Unit tests: claude-runner (the single adapter for the claude CLI).
 *
 * Infra: SIMULATED (spawnSync is injected, the streaming child is an EventEmitter).
 */

// @vitest-environment node
import { EventEmitter } from 'events';
import { describe, expect, it, vi } from 'vitest';
import {
  buildClaudeArgs,
  collectStreamResult,
  normalizeClaudeResult,
  parseClaudeJsonOutput,
  resolveBudgetUsd,
  runClaudeJson,
  spawnClaudeStream,
} from '../../claude-runner.js';

function resultJson(fields) {
  const message = { type: 'result', subtype: 'success', is_error: false, result: 'answer', total_cost_usd: 0.02, num_turns: 2, ...fields };
  return JSON.stringify(message);
}

describe('resolveBudgetUsd', () => {
  it('should return null when no cap is configured', () => {
    expect(resolveBudgetUsd({})).toBeNull();
    expect(resolveBudgetUsd({ AGENT_LAB_MAX_BUDGET_USD: '' })).toBeNull();
  });

  it('should read a positive number', () => {
    expect(resolveBudgetUsd({ AGENT_LAB_MAX_BUDGET_USD: '0.5' })).toBe(0.5);
  });

  it('should refuse a value that is not a positive number', () => {
    expect(() => resolveBudgetUsd({ AGENT_LAB_MAX_BUDGET_USD: 'cheap' })).toThrow('AGENT_LAB_MAX_BUDGET_USD must be a positive number, got "cheap"');
    expect(() => resolveBudgetUsd({ AGENT_LAB_MAX_BUDGET_USD: '0' })).toThrow('must be a positive number');
    expect(() => resolveBudgetUsd({ AGENT_LAB_MAX_BUDGET_USD: '-1' })).toThrow('must be a positive number');
  });
});

describe('buildClaudeArgs', () => {
  it('should ask for a single json result by default', () => {
    const args = buildClaudeArgs({ prompt: 'do it' });

    expect(args).toEqual(['-p', 'do it', '--output-format', 'json']);
  });

  it('should add the tools, verbose streaming and the spending cap when asked', () => {
    const args = buildClaudeArgs({ prompt: 'do it', outputFormat: 'stream-json', allowedTools: ['Read', 'Edit'], maxBudgetUsd: 1.5 });

    expect(args).toEqual(['-p', 'do it', '--allowed-tools', 'Read,Edit', '--output-format', 'stream-json', '--verbose', '--max-budget-usd', '1.5']);
  });
});

describe('buildClaudeArgs for an agent run', () => {
  it('should run the session as the agent with the given permission mode', () => {
    const args = buildClaudeArgs({ prompt: 'fix it', agent: 'mais_back_worker_two', permissionMode: 'acceptEdits', allowedTools: ['Read', 'Edit'] });

    expect(args).toEqual(['-p', 'fix it', '--allowed-tools', 'Read,Edit', '--output-format', 'json', '--agent', 'mais_back_worker_two', '--permission-mode', 'acceptEdits']);
  });

  it('should limit the tools, the setting sources and the MCP servers when asked', () => {
    const args = buildClaudeArgs({ prompt: 'fix it', tools: ['Read', 'Edit'], allowedTools: ['Read', 'Edit'], settingSources: ['project'], strictMcpConfig: true });

    expect(args).toEqual(['-p', 'fix it', '--tools', 'Read,Edit', '--allowed-tools', 'Read,Edit', '--output-format', 'json', '--setting-sources', 'project', '--strict-mcp-config']);
  });

  it('should pass settings as JSON and the permission prompt policy when asked', () => {
    const args = buildClaudeArgs({ prompt: 'fix it', settings: { sandbox: { enabled: true } }, permissionPrompts: 'none' });

    expect(args).toEqual(['-p', 'fix it', '--output-format', 'json', '--settings', '{"sandbox":{"enabled":true}}', '--permission-prompts', 'none']);
  });
});

describe('normalizeClaudeResult', () => {
  it('should return the answer with its cost and turns', () => {
    const outcome = normalizeClaudeResult({ type: 'result', subtype: 'success', is_error: false, result: 'answer', total_cost_usd: 0.02, num_turns: 2 });

    expect(outcome).toEqual({ ok: true, output: 'answer', failure: null, cost_usd: 0.02, num_turns: 2 });
  });

  it('should fail on is_error even when the subtype says success', () => {
    const message = { type: 'result', subtype: 'success', is_error: true, terminal_reason: 'api_error', result: 'Authentication error', total_cost_usd: 0, num_turns: 1 };

    const outcome = normalizeClaudeResult(message);

    expect(outcome.ok).toBe(false);
    expect(outcome.output).toBe('');
    expect(outcome.failure).toBe('claude reported an error (api_error): Authentication error');
    expect(outcome.cost_usd).toBe(0);
  });

  it('should fail on an error subtype and name it', () => {
    const outcome = normalizeClaudeResult({ type: 'result', subtype: 'error_max_budget_usd', is_error: true, total_cost_usd: 1.01 });

    expect(outcome.failure).toBe('claude reported an error (error_max_budget_usd)');
    expect(outcome.cost_usd).toBe(1.01);
  });

  it('should truncate the error detail to 200 characters', () => {
    const longText = 'x'.repeat(500);

    const outcome = normalizeClaudeResult({ type: 'result', is_error: true, result: longText });

    const expectedDetail = 'x'.repeat(200);
    expect(outcome.failure).toBe(`claude reported an error (unknown): ${expectedDetail}`);
  });

  it('should fail on a blank answer', () => {
    const outcome = normalizeClaudeResult({ type: 'result', subtype: 'success', is_error: false, result: '  \n' });

    expect(outcome.failure).toBe('claude returned an empty result');
  });

  it('should report missing cost and turns as null', () => {
    const outcome = normalizeClaudeResult({ type: 'result', subtype: 'success', result: 'answer' });

    expect(outcome.cost_usd).toBeNull();
    expect(outcome.num_turns).toBeNull();
  });
});

describe('parseClaudeJsonOutput', () => {
  it('should read the single result object', () => {
    const outcome = parseClaudeJsonOutput(resultJson({}));

    expect(outcome.output).toBe('answer');
  });

  it('should take the last result of a message array', () => {
    const messages = [{ type: 'system' }, { type: 'result', result: 'first' }, { type: 'result', result: 'last' }];

    const outcome = parseClaudeJsonOutput(JSON.stringify(messages));

    expect(outcome.output).toBe('last');
  });

  it('should return null when there is no result message', () => {
    expect(parseClaudeJsonOutput('plain text')).toBeNull();
    expect(parseClaudeJsonOutput('')).toBeNull();
    expect(parseClaudeJsonOutput('{"type":"assistant"}')).toBeNull();
    expect(parseClaudeJsonOutput('null')).toBeNull();
  });
});

describe('runClaudeJson', () => {
  const baseOptions = { claudeBin: '/fake/claude', prompt: 'task', cwd: '/workspace', env: { A: '1' } };

  it('should spawn claude once with the json arguments and no shell', () => {
    const spawnSyncImpl = vi.fn().mockReturnValue({ status: 0, stdout: resultJson({}), stderr: '' });

    const outcome = runClaudeJson({ ...baseOptions, timeoutMs: 5000, maxBudgetUsd: 2 }, spawnSyncImpl);

    expect(spawnSyncImpl).toHaveBeenCalledTimes(1);
    const [bin, args, spawnOptions] = spawnSyncImpl.mock.calls[0];
    expect(bin).toBe('/fake/claude');
    expect(args).toEqual(['-p', 'task', '--output-format', 'json', '--max-budget-usd', '2']);
    expect(spawnOptions.timeout).toBe(5000);
    expect(spawnOptions.cwd).toBe('/workspace');
    expect(spawnOptions.env).toEqual({ A: '1' });
    expect(spawnOptions.shell).toBeUndefined();
    expect(outcome.ok).toBe(true);
    expect(outcome.output).toBe('answer');
    expect(outcome.exit_code).toBe(0);
    expect(outcome.cost_usd).toBe(0.02);
  });

  it('should fail on exit 0 when the result says is_error', () => {
    const stdout = resultJson({ is_error: true, terminal_reason: 'api_error', result: 'Authentication error' });
    const spawnSyncImpl = vi.fn().mockReturnValue({ status: 0, stdout, stderr: '' });

    const outcome = runClaudeJson(baseOptions, spawnSyncImpl);

    expect(outcome.ok).toBe(false);
    expect(outcome.exit_code).toBe(0);
    expect(outcome.failure).toBe('claude reported an error (api_error): Authentication error');
  });

  it('should report a timeout', () => {
    const spawnResult = { error: { code: 'ETIMEDOUT', message: 'spawnSync claude ETIMEDOUT' }, status: null, stdout: '' };
    const spawnSyncImpl = vi.fn().mockReturnValue(spawnResult);

    const outcome = runClaudeJson({ ...baseOptions, timeoutMs: 90_000 }, spawnSyncImpl);

    expect(outcome.failure).toBe('timed out after 90000ms');
    expect(outcome.exit_code).toBe(1);
  });

  it('should report a spawn error with its message', () => {
    const spawnResult = { error: { code: 'ENOENT', message: 'spawnSync /fake/claude ENOENT' }, status: null };
    const spawnSyncImpl = vi.fn().mockReturnValue(spawnResult);

    const outcome = runClaudeJson(baseOptions, spawnSyncImpl);

    expect(outcome.failure).toBe('spawnSync /fake/claude ENOENT');
  });

  it('should describe a non-zero exit with stderr when there is no result message', () => {
    const spawnSyncImpl = vi.fn().mockReturnValue({ status: 2, stdout: '', stderr: 'unknown option\n' });

    const outcome = runClaudeJson(baseOptions, spawnSyncImpl);

    expect(outcome.failure).toBe('claude exited with status 2: unknown option');
    expect(outcome.exit_code).toBe(2);
  });

  it('should never accept the answer of a run that exited non-zero', () => {
    const spawnSyncImpl = vi.fn().mockReturnValue({ status: 1, stdout: resultJson({}), stderr: '' });

    const outcome = runClaudeJson(baseOptions, spawnSyncImpl);

    expect(outcome.ok).toBe(false);
    expect(outcome.output).toBe('');
    expect(outcome.failure).toContain('claude exited with status 1');
  });

  it('should fail when stdout is not a json result', () => {
    const textRun = vi.fn().mockReturnValue({ status: 0, stdout: 'Here is your code', stderr: '' });
    const emptyRun = vi.fn().mockReturnValue({ status: 0, stdout: ' \n', stderr: '' });

    expect(runClaudeJson(baseOptions, textRun).failure).toBe('claude did not return a JSON result');
    expect(runClaudeJson(baseOptions, emptyRun).failure).toBe('claude returned empty output');
  });
});

function fakeStreamChild() {
  const child = new EventEmitter();
  child.stdout = new EventEmitter();
  child.stderr = new EventEmitter();
  return child;
}

describe('spawnClaudeStream', () => {
  it('should spawn claude with stream-json arguments and piped output', () => {
    const child = fakeStreamChild();
    const spawnImpl = vi.fn().mockReturnValue(child);

    const returned = spawnClaudeStream({ claudeBin: '/fake/claude', prompt: 'patch', allowedTools: ['Read', 'Write'], cwd: '/workspace', env: {} }, spawnImpl);

    expect(returned).toBe(child);
    const expectedArgs = ['-p', 'patch', '--allowed-tools', 'Read,Write', '--output-format', 'stream-json', '--verbose'];
    expect(spawnImpl).toHaveBeenCalledWith('/fake/claude', expectedArgs, { cwd: '/workspace', env: {}, stdio: ['ignore', 'pipe', 'pipe'] });
  });
});

describe('collectStreamResult', () => {
  it('should resolve with the result line even when it arrives split in chunks', async () => {
    const child = fakeStreamChild();
    const pending = collectStreamResult(child);
    const line = `${resultJson({ result: 'patched' })}\n`;

    child.stdout.emit('data', Buffer.from('{"type":"assistant"}\n'));
    child.stdout.emit('data', Buffer.from(line.slice(0, 20)));
    child.stdout.emit('data', Buffer.from(line.slice(20)));
    child.emit('close', 0);
    const outcome = await pending;

    expect(outcome).toEqual({ ok: true, output: 'patched', failure: null, cost_usd: 0.02, num_turns: 2, exit_code: 0 });
  });

  it('should read a final result line that has no trailing newline', async () => {
    const child = fakeStreamChild();
    const pending = collectStreamResult(child);

    child.stdout.emit('data', Buffer.from(resultJson({ is_error: true, result: 'boom' })));
    child.emit('close', 0);
    const outcome = await pending;

    expect(outcome.ok).toBe(false);
    expect(outcome.failure).toBe('claude reported an error (success): boom');
  });

  it('should fail when the run ends without a result', async () => {
    const child = fakeStreamChild();
    const pending = collectStreamResult(child);

    child.emit('close', 3);
    const outcome = await pending;

    expect(outcome.failure).toBe('claude exited with status 3 without a result');
    expect(outcome.exit_code).toBe(3);
  });

  it('should resolve, not reject, when claude cannot start', async () => {
    const child = fakeStreamChild();
    const pending = collectStreamResult(child);

    child.emit('error', new Error('spawn /nope/claude ENOENT'));
    child.emit('close', -2);
    const outcome = await pending;

    expect(outcome.failure).toBe('claude could not start: spawn /nope/claude ENOENT');
    expect(outcome.exit_code).toBe(127);
  });
});
