import { existsSync } from 'fs';
import { resolveClaudeBin } from './server/claude-bin.js';
import { harnessUnavailable, toHarnessResult } from './benchmark-scoring.js';
import { resolveBudgetUsd, runClaudeJson } from './claude-runner.js';

const CLAUDE_BIN = resolveClaudeBin();

// Tools an agent may use inside a scenario sandbox: it reads and edits files,
// it runs no commands on this machine.
const SANDBOX_TOOLS = ['Read', 'Edit', 'Write', 'Glob', 'Grep'];
const SANDBOX_PERMISSION_MODE = 'acceptEdits';

/**
 * Run a task as the agent itself (`claude --agent`) inside a scenario sandbox.
 * The sandbox holds the agent definition to measure under .claude/agents/.
 *
 * @param {{agentName: string, taskPrompt: string, sandboxDir: string, timeoutMs: number}} input
 * @returns {{output: string, elapsed_ms: number, exit_code: number, error: string|null, cost_usd: number|null, num_turns: number|null}}
 */
export function runSandboxTask({ agentName, taskPrompt, sandboxDir, timeoutMs }) {
  if (!existsSync(CLAUDE_BIN)) {
    return harnessUnavailable('claude binary not found', 127);
  }

  const { CLAUDECODE: _CC, ...cleanEnv } = process.env;

  const run = runClaudeJson({
    claudeBin: CLAUDE_BIN,
    prompt: taskPrompt,
    cwd: sandboxDir,
    env: cleanEnv,
    timeoutMs,
    agent: agentName,
    allowedTools: SANDBOX_TOOLS,
    permissionMode: SANDBOX_PERMISSION_MODE,
    maxBudgetUsd: resolveBudgetUsd(cleanEnv)
  });

  return toHarnessResult(run);
}
