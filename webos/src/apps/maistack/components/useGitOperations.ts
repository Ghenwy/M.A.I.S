// useGitOperations — Git operations composable.
// Extracted business logic for staging, committing, pushing, pulling, and branch operations.

import type { GitPort } from '../providers/ShellGitAdapter';
import type { GitFile, GitBranchInfo } from '../domain/git';

export interface GitOperationsState {
  opLoading: boolean;
  opError: string | null;
  handleStage: (file: GitFile) => Promise<void>;
  handleUnstage: (file: GitFile) => Promise<void>;
  handleCommit: (message: string) => Promise<void>;
  handlePush: () => Promise<void>;
  handlePull: () => Promise<void>;
  handleSwitchBranch: (name: string, branchInfo: GitBranchInfo | null) => Promise<void>;
  handleCreateBranch: (name: string) => Promise<void>;
}

export function useGitOperations(
  gitService: GitPort,
  loadStatus: () => Promise<void>,
  loadBranches: () => Promise<void>
): GitOperationsState {
  let opLoading = $state(false);
  let opError = $state<string | null>(null);

  async function handleStage(file: GitFile): Promise<void> {
    opLoading = true;
    opError = null;
    try {
      await gitService.stage([file.path]);
      await loadStatus();
    } catch (e) {
      opError = e instanceof Error ? e.message : 'Stage failed';
    } finally {
      opLoading = false;
    }
  }

  async function handleUnstage(file: GitFile): Promise<void> {
    opLoading = true;
    opError = null;
    try {
      await gitService.unstage([file.path]);
      await loadStatus();
    } catch (e) {
      opError = e instanceof Error ? e.message : 'Unstage failed';
    } finally {
      opLoading = false;
    }
  }

  async function handleCommit(message: string): Promise<void> {
    if (!message.trim()) return;
    opLoading = true;
    opError = null;
    try {
      await gitService.commit(message.trim());
      await loadStatus();
    } catch (e) {
      opError = e instanceof Error ? e.message : 'Commit failed';
    } finally {
      opLoading = false;
    }
  }

  async function handlePush(): Promise<void> {
    opLoading = true;
    opError = null;
    try {
      await gitService.push();
      await loadStatus();
    } catch (e) {
      opError = e instanceof Error ? e.message : 'Push failed';
    } finally {
      opLoading = false;
    }
  }

  async function handlePull(): Promise<void> {
    opLoading = true;
    opError = null;
    try {
      await gitService.pull();
      await loadStatus();
    } catch (e) {
      opError = e instanceof Error ? e.message : 'Pull failed';
    } finally {
      opLoading = false;
    }
  }

  async function handleSwitchBranch(name: string, branchInfo: GitBranchInfo | null): Promise<void> {
    if (!branchInfo || name === branchInfo.current) return;
    opLoading = true;
    opError = null;
    try {
      await gitService.switchBranch(name);
      await loadBranches();
    } catch (e) {
      opError = e instanceof Error ? e.message : 'Switch branch failed';
    } finally {
      opLoading = false;
    }
  }

  async function handleCreateBranch(name: string): Promise<void> {
    if (!name.trim()) return;
    opLoading = true;
    opError = null;
    try {
      await gitService.createBranch(name.trim());
      await loadBranches();
    } catch (e) {
      opError = e instanceof Error ? e.message : 'Create branch failed';
    } finally {
      opLoading = false;
    }
  }

  return {
    get opLoading() { return opLoading; },
    get opError() { return opError; },
    handleStage,
    handleUnstage,
    handleCommit,
    handlePush,
    handlePull,
    handleSwitchBranch,
    handleCreateBranch
  };
}
