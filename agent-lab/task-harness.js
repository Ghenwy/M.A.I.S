import { existsSync } from 'fs';
import { resolveClaudeBin } from './server/claude-bin.js';
import { harnessUnavailable, toHarnessResult } from './benchmark-scoring.js';
import { resolveBudgetUsd, runClaudeJson } from './claude-runner.js';

const CLAUDE_BIN = resolveClaudeBin();

// Tools an agent may use inside a scenario sandbox: it reads and edits files,
// it runs no commands on this machine. They are the only tools that exist in
// the session (--tools), not just the ones that skip a prompt: a permission rule
// of the person running the bench must not hand the agent a shell.
const SANDBOX_TOOLS = ['Read', 'Edit', 'Write', 'Glob', 'Grep'];
const SANDBOX_PERMISSION_MODE = 'acceptEdits';

// The session sees only the sandbox: no settings, CLAUDE.md, rules, hooks or
// agents from the home of whoever runs the bench, no auto memory and no MCP
// server. Otherwise a personal CLAUDE.md shapes both definitions under test
// alike and the comparison measures the machine, not the definition.
const SANDBOX_SETTING_SOURCES = ['project'];
const SANDBOX_ENV = {
  CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1',
  ENABLE_CLAUDEAI_MCP_SERVERS: 'false'
};

/**
 * Options for the claude CLI run of one sandbox task (pure).
 *
 * @param {{agentName: string, taskPrompt: string, sandboxDir: string, timeoutMs: number, claudeBin: string, env: NodeJS.ProcessEnv}} input
 *   env is the environment of the bench process; the run gets a copy without
 *   CLAUDECODE and with SANDBOX_ENV on top.
 * @returns {object} Options for runClaudeJson.
 */
export function sandboxRunOptions({ agentName, taskPrompt, sandboxDir, timeoutMs, claudeBin, env }) {
  const { CLAUDECODE: _CC, ...inheritedEnv } = env;
  const cleanEnv = { ...inheritedEnv, ...SANDBOX_ENV };
  const budgetUsd = resolveBudgetUsd(cleanEnv);
  return {
    claudeBin,
    prompt: taskPrompt,
    cwd: sandboxDir,
    env: cleanEnv,
    timeoutMs,
    agent: agentName,
    tools: SANDBOX_TOOLS,
    allowedTools: SANDBOX_TOOLS,
    permissionMode: SANDBOX_PERMISSION_MODE,
    settingSources: SANDBOX_SETTING_SOURCES,
    strictMcpConfig: true,
    maxBudgetUsd: budgetUsd
  };
}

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

  const options = sandboxRunOptions({ agentName, taskPrompt, sandboxDir, timeoutMs, claudeBin: CLAUDE_BIN, env: process.env });
  const run = runClaudeJson(options);
  return toHarnessResult(run);
}
