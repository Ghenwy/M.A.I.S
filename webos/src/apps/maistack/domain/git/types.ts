// Domain types for Git operations.
// Pure TypeScript interfaces — no Svelte imports.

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

export type GitTab = 'status' | 'diff' | 'log' | 'branches';
