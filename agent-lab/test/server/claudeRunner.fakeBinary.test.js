/**
 * Integration tests: claude-runner against a real child process.
 *
 * Infra: REAL process spawn of test/fixtures/fake-claude.mjs (no model, no network).
 */

// @vitest-environment node
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { describe, expect, it } from 'vitest';
import { collectStreamResult, runClaudeJson, spawnClaudeStream } from '../../claude-runner.js';

const here = dirname(fileURLToPath(import.meta.url));
const FAKE_CLAUDE = resolve(here, '..', 'fixtures', 'fake-claude.mjs');
const usesShebang = process.platform !== 'win32';

function optionsFor(mode, extra = {}) {
  const env = { PATH: process.env.PATH, FAKE_CLAUDE_MODE: mode };
  return { claudeBin: FAKE_CLAUDE, prompt: 'task', cwd: here, env, ...extra };
}

describe.skipIf(!usesShebang)('runClaudeJson with a fake claude binary', () => {
  it('should return the answer and the cost of a successful run', () => {
    const outcome = runClaudeJson(optionsFor('ok'));

    expect(outcome.ok).toBe(true);
    expect(outcome.output).toBe('const answer = 42;');
    expect(outcome.cost_usd).toBe(0.0042);
    expect(outcome.num_turns).toBe(1);
    expect(outcome.exit_code).toBe(0);
  });

  it('should fail when claude exits 0 but is not signed in', () => {
    const outcome = runClaudeJson(optionsFor('not_signed_in'));

    expect(outcome.ok).toBe(false);
    expect(outcome.exit_code).toBe(0);
    expect(outcome.failure).toBe('claude reported an error (api_error): Authentication error');
  });

  it('should fail when the spending cap stops the run', () => {
    const outcome = runClaudeJson(optionsFor('over_budget'));

    expect(outcome.failure).toBe('claude reported an error (error_max_budget_usd)');
  });

  it('should pass the spending cap and the tools to the binary', () => {
    const outcome = runClaudeJson(optionsFor('echo_args', { maxBudgetUsd: 0.75, allowedTools: ['Read'] }));

    const receivedArgs = JSON.parse(outcome.output);
    expect(receivedArgs).toEqual(['--allowed-tools', 'Read', '--output-format', 'json', '--max-budget-usd', '0.75']);
  });

  it('should fail on a blank answer, on plain text and on a non-zero exit', () => {
    expect(runClaudeJson(optionsFor('empty')).failure).toBe('claude returned an empty result');
    expect(runClaudeJson(optionsFor('plain_text')).failure).toBe('claude did not return a JSON result');
    expect(runClaudeJson(optionsFor('exit_2')).failure).toBe('claude exited with status 2: unknown option');
  });

  it('should stop a run that exceeds its time limit', () => {
    const outcome = runClaudeJson(optionsFor('hang', { timeoutMs: 300 }));

    expect(outcome.ok).toBe(false);
    expect(outcome.failure).toBe('timed out after 300ms');
    expect(outcome.elapsed_ms).toBeLessThan(5000);
  });

  it('should report a binary that does not exist', () => {
    const outcome = runClaudeJson(optionsFor('ok', { claudeBin: resolve(here, 'no-such-claude') }));

    expect(outcome.ok).toBe(false);
    expect(outcome.failure).toContain('ENOENT');
  });
});

describe.skipIf(!usesShebang)('streaming runs with a fake claude binary', () => {
  it('should resolve with the result of a streamed run', async () => {
    const child = spawnClaudeStream(optionsFor('ok', { allowedTools: ['Read'] }));

    const outcome = await collectStreamResult(child);

    expect(outcome.ok).toBe(true);
    expect(outcome.output).toBe('const answer = 42;');
    expect(outcome.exit_code).toBe(0);
  });

  it('should resolve with a failure when the streamed run is not signed in', async () => {
    const child = spawnClaudeStream(optionsFor('not_signed_in'));

    const outcome = await collectStreamResult(child);

    expect(outcome.failure).toBe('claude reported an error (api_error): Authentication error');
  });

  it('should resolve with a failure when the binary does not exist', async () => {
    const child = spawnClaudeStream(optionsFor('ok', { claudeBin: resolve(here, 'no-such-claude') }));

    const outcome = await collectStreamResult(child);

    expect(outcome.ok).toBe(false);
    expect(outcome.failure).toContain('claude could not start');
    expect(outcome.exit_code).toBe(127);
  });
});
