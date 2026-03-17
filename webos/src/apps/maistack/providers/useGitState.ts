// Git state composable for MaiStackGit component.
// Encapsulates all reactive state and data loading operations.

import type { GitStatus, GitCommit, GitBranchInfo, GitFile } from './ShellGitAdapter';
import { ShellGitAdapter } from './ShellGitAdapter';
import { getMaisRoot } from '../../../services/MaisPathService';

export type GitTab = 'status' | 'diff' | 'log' | 'branches';
export type ThemeMode = 'light' | 'dark';

export interface GitState {
  // Tab state
  activeTab: GitTab;

  // Data
  gitStatus: GitStatus | null;
  diffOutput: string;
  diffSelectedFile: string | null;
  logCommits: GitCommit[];
  branchInfo: GitBranchInfo | null;

  // Form inputs
  commitMessage: string;
  newBranchName: string;

  // UI states
  loading: boolean;
  error: string | null;
  opLoading: boolean;
  opError: string | null;
}

const initialState = (): GitState => ({
  activeTab: 'status',
  gitStatus: null,
  diffOutput: '',
  diffSelectedFile: null,
  logCommits: [],
  branchInfo: null,
  commitMessage: '',
  newBranchName: '',
  loading: false,
  error: null,
  opLoading: false,
  opError: null,
});

export function createGitState() {
  const state = $state<GitState>(initialState());
  const adapter = new ShellGitAdapter(getMaisRoot());

  // Data loading functions
  async function loadStatus(): Promise<void> {
    state.loading = true;
    state.error = null;
    try {
      state.gitStatus = await adapter.status();
    } catch (e) {
      state.error = e instanceof Error ? e.message : 'Failed to load git status';
    } finally {
      state.loading = false;
    }
  }

  async function loadDiff(file?: string): Promise<void> {
    state.loading = true;
    state.error = null;
    try {
      state.diffOutput = await adapter.diff(file);
      if (file) state.diffSelectedFile = file;
    } catch (e) {
      state.error = e instanceof Error ? e.message : 'Failed to load diff';
    } finally {
      state.loading = false;
    }
  }

  async function loadLog(): Promise<void> {
    state.loading = true;
    state.error = null;
    try {
      state.logCommits = await adapter.log(20);
    } catch (e) {
      state.error = e instanceof Error ? e.message : 'Failed to load log';
    } finally {
      state.loading = false;
    }
  }

  async function loadBranches(): Promise<void> {
    state.loading = true;
    state.error = null;
    try {
      state.branchInfo = await adapter.branches();
    } catch (e) {
      state.error = e instanceof Error ? e.message : 'Failed to load branches';
    } finally {
      state.loading = false;
    }
  }

  // Tab switching with data loading
  function switchTab(tab: GitTab): void {
    state.activeTab = tab;
    switch (tab) {
      case 'status': loadStatus(); break;
      case 'diff': loadDiff(); break;
      case 'log': loadLog(); break;
      case 'branches': loadBranches(); break;
    }
  }

  // Git operations
  async function stage(files: string[]): Promise<void> {
    state.opLoading = true;
    state.opError = null;
    try {
      await adapter.stage(files);
      await loadStatus();
    } catch (e) {
      state.opError = e instanceof Error ? e.message : 'Stage failed';
    } finally {
      state.opLoading = false;
    }
  }

  async function unstage(files: string[]): Promise<void> {
    state.opLoading = true;
    state.opError = null;
    try {
      await adapter.unstage(files);
      await loadStatus();
    } catch (e) {
      state.opError = e instanceof Error ? e.message : 'Unstage failed';
    } finally {
      state.opLoading = false;
    }
  }

  async function commit(message: string): Promise<void> {
    if (!message.trim()) return;
    state.opLoading = true;
    state.opError = null;
    try {
      await adapter.commit(message.trim());
      state.commitMessage = '';
      await loadStatus();
    } catch (e) {
      state.opError = e instanceof Error ? e.message : 'Commit failed';
    } finally {
      state.opLoading = false;
    }
  }

  async function push(): Promise<void> {
    state.opLoading = true;
    state.opError = null;
    try {
      await adapter.push();
      await loadStatus();
    } catch (e) {
      state.opError = e instanceof Error ? e.message : 'Push failed';
    } finally {
      state.opLoading = false;
    }
  }

  async function pull(): Promise<void> {
    state.opLoading = true;
    state.opError = null;
    try {
      await adapter.pull();
      await loadStatus();
    } catch (e) {
      state.opError = e instanceof Error ? e.message : 'Pull failed';
    } finally {
      state.opLoading = false;
    }
  }

  async function switchBranch(name: string): Promise<void> {
    if (!state.branchInfo || name === state.branchInfo.current) return;
    state.opLoading = true;
    state.opError = null;
    try {
      await adapter.switchBranch(name);
      await loadBranches();
    } catch (e) {
      state.opError = e instanceof Error ? e.message : 'Switch branch failed';
    } finally {
      state.opLoading = false;
    }
  }

  async function createBranch(name: string): Promise<void> {
    if (!name.trim()) return;
    state.opLoading = true;
    state.opError = null;
    try {
      await adapter.createBranch(name.trim());
      state.newBranchName = '';
      await loadBranches();
    } catch (e) {
      state.opError = e instanceof Error ? e.message : 'Create branch failed';
    } finally {
      state.opLoading = false;
    }
  }

  return {
    get state() { return state; },
    loadStatus,
    loadDiff,
    loadLog,
    loadBranches,
    switchTab,
    stage,
    unstage,
    commit,
    push,
    pull,
    switchBranch,
    createBranch,
  };
}
