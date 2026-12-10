import { readFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { resolveClaudeBin } from './server/claude-bin.js';
import { harnessUnavailable, toHarnessResult } from './benchmark-scoring.js';
import { DEFAULT_TIMEOUT_MS, resolveBudgetUsd, runClaudeJson } from './claude-runner.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const CLAUDE_BIN = resolveClaudeBin();

// Walk up to project root
let projectRoot = __dirname;
while (projectRoot !== '/' && !existsSync(resolve(projectRoot, '.claude'))) {
  projectRoot = dirname(projectRoot);
}

/**
 * Run a task prompt against a specific agent via claude CLI.
 * Strips CLAUDECODE env var to prevent nesting guards.
 *
 * @param {string} agentName - Agent frontmatter name (e.g., 'mais_back_worker_one')
 * @param {string} taskPrompt - Task description
 * @returns {{output: string, elapsed_ms: number, exit_code: number, error: string|null, cost_usd: number|null, num_turns: number|null}}
 */
export function runTask(agentName, taskPrompt) {
  if (!existsSync(CLAUDE_BIN)) {
    return harnessUnavailable('claude binary not found', 127);
  }

  const agentPath = resolve(projectRoot, '.claude', 'agents', `${agentName}.md`);
  if (!existsSync(agentPath)) {
    return harnessUnavailable(`agent file not found ${agentPath}`, 1);
  }

  const raw = readFileSync(agentPath, 'utf8');
  // Strip YAML frontmatter (---...---) so claude CLI doesn't parse it as flags
  const agentContent = raw.startsWith('---')
    ? raw.replace(/^---[\s\S]*?---\n?/, '').trimStart()
    : raw;
  const fullPrompt = `${agentContent}\n\nTASK:\n${taskPrompt}`;

  // Strip CLAUDECODE so child process can spawn
  const { CLAUDECODE: _CC, ...cleanEnv } = process.env;

  const run = runClaudeJson({
    claudeBin: CLAUDE_BIN,
    prompt: fullPrompt,
    cwd: projectRoot,
    env: cleanEnv,
    timeoutMs: DEFAULT_TIMEOUT_MS,
    maxBudgetUsd: resolveBudgetUsd(cleanEnv)
  });

  // An error result (e.g. not signed in), a timeout or an empty answer is a
  // harness failure, never an agent answer to be scored.
  return toHarnessResult(run);
}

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

// CLI: node task-harness.js --agent mais_back_worker_one --task "..."
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const get = (flag) => {
    const i = args.indexOf(flag);
    return i >= 0 ? args[i + 1] : null;
  };

  const agentName = get('--agent');
  const taskPrompt = get('--task');

  if (!agentName || !taskPrompt) {
    console.error('Usage: node task-harness.js --agent <name> --task "<prompt>"');
    process.exit(1);
  }

  const r = runTask(agentName, taskPrompt);
  process.stdout.write(JSON.stringify(r, null, 2) + '\n');
  process.exit(r.exit_code > 0 && !r.output ? 1 : 0);
}
