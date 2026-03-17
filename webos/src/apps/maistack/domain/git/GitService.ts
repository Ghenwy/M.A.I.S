// GitService — Pure fetch functions for Git operations.
// Domain layer: no Svelte imports, no UI dependencies.

import type { GitStatus, GitCommit, GitBranchInfo } from './types';
import { ShellGitAdapter } from '../../providers/ShellGitAdapter';

export class GitService {
  constructor(private readonly adapter: ShellGitAdapter) {}

  async status(): Promise<GitStatus> {
    return this.adapter.status();
  }

  async diff(file?: string): Promise<string> {
    return this.adapter.diff(file);
  }

  async log(limit = 20): Promise<GitCommit[]> {
    return this.adapter.log(limit);
  }

  async branches(): Promise<GitBranchInfo> {
    return this.adapter.branches();
  }

  async stage(files: string[]): Promise<void> {
    await this.adapter.stage(files);
  }

  async unstage(files: string[]): Promise<void> {
    await this.adapter.unstage(files);
  }

  async commit(message: string, files?: string[]): Promise<void> {
    await this.adapter.commit(message, files);
  }

  async push(remote?: string, branch?: string): Promise<void> {
    await this.adapter.push(remote, branch);
  }

  async pull(remote?: string, branch?: string): Promise<void> {
    await this.adapter.pull(remote, branch);
  }

  async createBranch(name: string): Promise<void> {
    await this.adapter.createBranch(name);
  }

  async switchBranch(name: string): Promise<void> {
    await this.adapter.switchBranch(name);
  }
}
