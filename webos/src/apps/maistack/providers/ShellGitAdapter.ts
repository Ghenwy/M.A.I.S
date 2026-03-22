// ShellGitAdapter — PORT-004: Git operations via WebOS /api/shell/exec endpoint.
// All git commands run with explicit timeouts: 5s for read ops, 30s for network ops.

import { fetchWithCsrf } from '../../../services/CsrfService';

const SHELL_API = '/api/shell/exec';
const TIMEOUT_READ = 5000;
const TIMEOUT_NET = 30000;

// ── Interfaces ────────────────────────────────────────────────────────────────

export interface GitPort {
  status(): Promise<GitStatus>;
  diff(file?: string): Promise<string>;
  log(limit?: number): Promise<GitCommit[]>;
  branches(): Promise<GitBranchInfo>;
  commit(message: string, files?: string[]): Promise<void>;
  push(remote?: string, branch?: string): Promise<void>;
  pull(remote?: string, branch?: string): Promise<void>;
  stage(files: string[]): Promise<void>;
  unstage(files: string[]): Promise<void>;
  createBranch(name: string): Promise<void>;
  switchBranch(name: string): Promise<void>;
}

export interface GitStatus {
  branch: string;
  ahead: number;
  behind: number;
  staged: GitFile[];
  unstaged: GitFile[];
  untracked: string[];
}

export interface GitFile {
  path: string;
  status: 'M' | 'A' | 'D' | 'R' | '?';
}

export interface GitCommit {
  hash: string;
  shortHash: string;
  message: string;
  author: string;
  date: string;
  timestamp: number;
}

export interface GitBranchInfo {
  current: string;
  local: string[];
  remote: string[];
}

// ── Shell exec helper ─────────────────────────────────────────────────────────

interface ExecResult {
  stdout: string;
  stderr: string;
  exitCode: number;
}

async function exec(
  cmd: string,
  args: string[],
  cwd: string,
  timeoutMs: number,
): Promise<ExecResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetchWithCsrf(SHELL_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cmd, args: args.join('\x00'), cwd }),
      signal: controller.signal,
    });

    clearTimeout(timer);

    if (!res.ok) {
      throw new Error(`Shell exec HTTP ${res.status}`);
    }

    const json = await res.json() as { stdout?: string; stderr?: string; exitCode?: number };
    return {
      stdout: json.stdout ?? '',
      stderr: json.stderr ?? '',
      exitCode: json.exitCode ?? 0,
    };
  } catch (err) {
    clearTimeout(timer);
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error(`Git command timed out after ${timeoutMs}ms`);
    }
    throw err;
  }
}

// ── Parser helpers ────────────────────────────────────────────────────────────

function parseStatusLine(line: string): { xy: string; path: string } | null {
  if (line.length < 3) return null;
  const xy = line.slice(0, 2);
  const path = line.slice(3).trim();
  return { xy, path };
}

function mapGitStatusChar(char: string): GitFile['status'] {
  switch (char) {
    case 'A': return 'A';
    case 'D': return 'D';
    case 'R': return 'R';
    case '?': return '?';
    default: return 'M';
  }
}

function parseAheadBehind(output: string): { ahead: number; behind: number } {
  const aheadMatch = /ahead (\d+)/.exec(output);
  const behindMatch = /behind (\d+)/.exec(output);
  return {
    ahead: aheadMatch ? parseInt(aheadMatch[1], 10) : 0,
    behind: behindMatch ? parseInt(behindMatch[1], 10) : 0,
  };
}

// ── ShellGitAdapter ───────────────────────────────────────────────────────────

export class ShellGitAdapter implements GitPort {
  constructor(private readonly cwd: string) { }

  async status(): Promise<GitStatus> {
    const [porcelainResult, branchResult] = await Promise.all([
      exec('git', ['status', '--porcelain=v1', '-u'], this.cwd, TIMEOUT_READ),
      exec('git', ['status', '-sb'], this.cwd, TIMEOUT_READ),
    ]);

    // Parse branch name from first line of -sb output: ## branch...origin/branch [ahead N]
    const firstLine = branchResult.stdout.split('\n')[0] ?? '';
    const branchMatch = /^## ([^.]+)/.exec(firstLine);
    const branch = branchMatch ? branchMatch[1].trim() : 'HEAD';
    const { ahead, behind } = parseAheadBehind(firstLine);

    const staged: GitFile[] = [];
    const unstaged: GitFile[] = [];
    const untracked: string[] = [];

    for (const line of porcelainResult.stdout.split('\n')) {
      const parsed = parseStatusLine(line);
      if (!parsed) continue;
      const { xy, path } = parsed;
      const x = xy[0]; // staged status
      const y = xy[1]; // unstaged status

      if (x === '?' && y === '?') {
        untracked.push(path);
        continue;
      }
      if (x !== ' ' && x !== '?') {
        staged.push({ path, status: mapGitStatusChar(x) });
      }
      if (y !== ' ' && y !== '?') {
        unstaged.push({ path, status: mapGitStatusChar(y) });
      }
    }

    return { branch, ahead, behind, staged, unstaged, untracked };
  }

  async diff(file?: string): Promise<string> {
    const args = file ? ['diff', 'HEAD', '--', file] : ['diff', 'HEAD'];
    const result = await exec('git', args, this.cwd, TIMEOUT_READ);
    return result.stdout;
  }

  async log(limit = 20): Promise<GitCommit[]> {
    // Format: hash|shortHash|date|author|message
    const fmt = '%H|%h|%aI|%an|%s';
    const result = await exec(
      'git',
      ['log', `--max-count=${limit}`, `--format=${fmt}`],
      this.cwd,
      TIMEOUT_READ,
    );

    return result.stdout
      .split('\n')
      .filter((l) => l.trim().length > 0)
      .map((line) => {
        const parts = line.split('|');
        const dateStr = parts[2] ?? '';
        return {
          hash: parts[0] ?? '',
          shortHash: parts[1] ?? '',
          date: dateStr,
          timestamp: dateStr ? new Date(dateStr).getTime() : 0,
          author: parts[3] ?? '',
          message: parts.slice(4).join('|'),
        };
      });
  }

  async branches(): Promise<GitBranchInfo> {
    const result = await exec(
      'git',
      ['branch', '-a', '--format=%(refname:short)|%(HEAD)'],
      this.cwd,
      TIMEOUT_READ,
    );

    let current = '';
    const local: string[] = [];
    const remote: string[] = [];

    for (const line of result.stdout.split('\n')) {
      const [ref, head] = line.split('|');
      if (!ref?.trim()) continue;
      const name = ref.trim();
      if (name.startsWith('remotes/')) {
        remote.push(name.replace(/^remotes\//, ''));
      } else {
        local.push(name);
        if (head?.trim() === '*') current = name;
      }
    }

    return { current, local, remote };
  }

  async commit(message: string, files?: string[]): Promise<void> {
    if (files && files.length > 0) {
      await exec('git', ['add', '--', ...files], this.cwd, TIMEOUT_READ);
    }
    const result = await exec('git', ['commit', '-m', message], this.cwd, TIMEOUT_READ);
    if (result.exitCode !== 0) {
      throw new Error(result.stderr || 'git commit failed');
    }
  }

  async push(remote = 'origin', branch?: string): Promise<void> {
    const args = branch ? ['push', remote, branch] : ['push', remote];
    const result = await exec('git', args, this.cwd, TIMEOUT_NET);
    if (result.exitCode !== 0) {
      throw new Error(result.stderr || 'git push failed');
    }
  }

  async pull(remote = 'origin', branch?: string): Promise<void> {
    const args = branch ? ['pull', remote, branch] : ['pull', remote];
    const result = await exec('git', args, this.cwd, TIMEOUT_NET);
    if (result.exitCode !== 0) {
      throw new Error(result.stderr || 'git pull failed');
    }
  }

  async stage(files: string[]): Promise<void> {
    if (files.length === 0) return;
    const result = await exec('git', ['add', '--', ...files], this.cwd, TIMEOUT_READ);
    if (result.exitCode !== 0) {
      throw new Error(result.stderr || 'git add failed');
    }
  }

  async unstage(files: string[]): Promise<void> {
    if (files.length === 0) return;
    const result = await exec('git', ['restore', '--staged', '--', ...files], this.cwd, TIMEOUT_READ);
    if (result.exitCode !== 0) {
      throw new Error(result.stderr || 'git restore --staged failed');
    }
  }

  async createBranch(name: string): Promise<void> {
    const result = await exec('git', ['checkout', '-b', name], this.cwd, TIMEOUT_READ);
    if (result.exitCode !== 0) {
      throw new Error(result.stderr || 'git checkout -b failed');
    }
  }

  async switchBranch(name: string): Promise<void> {
    const result = await exec('git', ['checkout', name], this.cwd, TIMEOUT_READ);
    if (result.exitCode !== 0) {
      throw new Error(result.stderr || 'git checkout failed');
    }
  }
}
