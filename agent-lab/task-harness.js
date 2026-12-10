import { spawnSync } from 'child_process';
import { readFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { resolveClaudeBin } from './server/claude-bin.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const CLAUDE_BIN = resolveClaudeBin();
const TIMEOUT_MS = 90_000;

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
 * @returns {{output: string, elapsed_ms: number, exit_code: number, error: string|null}}
 */
export function runTask(agentName, taskPrompt) {
  if (!existsSync(CLAUDE_BIN)) {
    return {
      output: '',
      elapsed_ms: 0,
      exit_code: 127,
      error: 'HARNESS_UNAVAILABLE: claude binary not found'
    };
  }

  const agentPath = resolve(projectRoot, '.claude', 'agents', `${agentName}.md`);
  if (!existsSync(agentPath)) {
    return {
      output: '',
      elapsed_ms: 0,
      exit_code: 1,
      error: `HARNESS_UNAVAILABLE: agent file not found ${agentPath}`
    };
  }

  const raw = readFileSync(agentPath, 'utf8');
  // Strip YAML frontmatter (---...---) so claude CLI doesn't parse it as flags
  const agentContent = raw.startsWith('---')
    ? raw.replace(/^---[\s\S]*?---\n?/, '').trimStart()
    : raw;
  const fullPrompt = `${agentContent}\n\nTASK:\n${taskPrompt}`;

  // Strip CLAUDECODE so child process can spawn
  const { CLAUDECODE: _CC, ...cleanEnv } = process.env;

  const t0 = Date.now();
  const result = spawnSync(CLAUDE_BIN, ['-p', fullPrompt, '--output-format', 'text'], {
    encoding: 'utf8',
    timeout: TIMEOUT_MS,
    cwd: projectRoot,
    env: cleanEnv,
    maxBuffer: 4 * 1024 * 1024
  });

  const elapsed_ms = Date.now() - t0;

  if (result.error) {
    const msg = result.error.code === 'ETIMEDOUT'
      ? `HARNESS_UNAVAILABLE: timed out after ${TIMEOUT_MS}ms`
      : `HARNESS_UNAVAILABLE: ${result.error.message}`;
    return { output: '', elapsed_ms, exit_code: result.status ?? 1, error: msg };
  }

  return {
    output: result.stdout || '',
    elapsed_ms,
    exit_code: result.status ?? 0,
    error: result.stderr?.trim() || null
  };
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
