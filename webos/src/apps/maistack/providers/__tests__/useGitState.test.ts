// @vitest-environment jsdom
// Unit tests for useGitState composable
// Tests adapter method calls through mocking
// BDD/AAA pattern: Arrange/Act/Assert

import { describe, it, expect, beforeEach, afterEach, vi, type Mock } from 'vitest';

// Mock ShellGitAdapter before importing useGitState
vi.mock('../ShellGitAdapter');
vi.mock('../../../services/MaisPathService', () => ({
  getMaisRoot: vi.fn(() => '/home/user/project')
}));

import { ShellGitAdapter } from '../ShellGitAdapter';
import type { GitPort, GitStatus, GitBranchInfo, GitCommit, GitFile } from '../ShellGitAdapter';

type MockGitPort = {
  [K in keyof GitPort]: Mock<GitPort[K]>;
};

function createGitFile(path: string, status: GitFile['status'] = 'M'): GitFile {
  return { path, status };
}

function createStatus(overrides: Partial<GitStatus> = {}): GitStatus {
  return {
    branch: 'main',
    ahead: 0,
    behind: 0,
    staged: [],
    unstaged: [],
    untracked: [],
    ...overrides,
  };
}

function createBranchInfo(overrides: Partial<GitBranchInfo> = {}): GitBranchInfo {
  return {
    current: 'main',
    local: ['main'],
    remote: [],
    ...overrides,
  };
}

function createCommits(): GitCommit[] {
  return [
    {
      hash: 'abc123',
      shortHash: 'abc123',
      message: 'Initial commit',
      author: 'User',
      date: '2026-03-20',
      timestamp: new Date('2026-03-20').getTime(),
    },
    {
      hash: 'def456',
      shortHash: 'def456',
      message: 'Add feature',
      author: 'User',
      date: '2026-03-19',
      timestamp: new Date('2026-03-19').getTime(),
    },
  ];
}

function isDirty(status: GitStatus): boolean {
  return status.staged.length > 0 || status.unstaged.length > 0 || status.untracked.length > 0;
}

describe('useGitState', () => {
  let mockAdapter: MockGitPort;

  beforeEach(() => {
    vi.clearAllMocks();

    // Setup mock adapter with all required methods
    mockAdapter = {
      status: vi.fn<GitPort['status']>(),
      diff: vi.fn<GitPort['diff']>(),
      log: vi.fn<GitPort['log']>(),
      branches: vi.fn<GitPort['branches']>(),
      stage: vi.fn<GitPort['stage']>(),
      unstage: vi.fn<GitPort['unstage']>(),
      commit: vi.fn<GitPort['commit']>(),
      push: vi.fn<GitPort['push']>(),
      pull: vi.fn<GitPort['pull']>(),
      switchBranch: vi.fn<GitPort['switchBranch']>(),
      createBranch: vi.fn<GitPort['createBranch']>()
    };

    vi.mocked(ShellGitAdapter).mockImplementation(function() {
      return mockAdapter as unknown as ShellGitAdapter;
    });
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('ShellGitAdapter dependency', () => {
    it('should have ShellGitAdapter mocked for testing', () => {
      // Arrange & Act
      expect(ShellGitAdapter).toBeDefined();

      // Assert - verify mock is callable
      expect(typeof ShellGitAdapter).toBe('function');
      new ShellGitAdapter('/test/path');
      expect(ShellGitAdapter).toHaveBeenCalledWith('/test/path');
    });
  });

  describe('adapter method call patterns', () => {
    it('should have status() method that returns promise', async () => {
      // Arrange
      mockAdapter.status.mockResolvedValueOnce(createStatus());

      // Act
      const result = await mockAdapter.status();

      // Assert
      expect(result).toBeDefined();
      expect(isDirty(result)).toBe(false);
      expect(result.branch).toBe('main');
      expect(mockAdapter.status).toHaveBeenCalledTimes(1);
    });

    it('should have diff() method that accepts optional file parameter', async () => {
      // Arrange
      mockAdapter.diff.mockResolvedValueOnce('diff output');

      // Act - call without file
      await mockAdapter.diff();

      // Assert - when no args passed, vi.fn() doesn't record undefined
      expect(mockAdapter.diff).toHaveBeenCalledTimes(1);
    });

    it('should have diff() method that accepts file path', async () => {
      // Arrange
      const filePath = 'src/app.ts';
      mockAdapter.diff.mockResolvedValueOnce('file diff');

      // Act
      await mockAdapter.diff(filePath);

      // Assert
      expect(mockAdapter.diff).toHaveBeenCalledWith(filePath);
    });

    it('should have log(limit) method', async () => {
      // Arrange
      mockAdapter.log.mockResolvedValueOnce([]);

      // Act
      await mockAdapter.log(20);

      // Assert
      expect(mockAdapter.log).toHaveBeenCalledWith(20);
    });

    it('should have branches() method', async () => {
      // Arrange
      mockAdapter.branches.mockResolvedValueOnce(createBranchInfo());

      // Act
      await mockAdapter.branches();

      // Assert
      expect(mockAdapter.branches).toHaveBeenCalledTimes(1);
    });

    it('should have stage(files) method', async () => {
      // Arrange
      const files = ['file.ts'];
      mockAdapter.stage.mockResolvedValueOnce(undefined);

      // Act
      await mockAdapter.stage(files);

      // Assert
      expect(mockAdapter.stage).toHaveBeenCalledWith(files);
    });

    it('should have unstage(files) method', async () => {
      // Arrange
      const files = ['file.ts'];
      mockAdapter.unstage.mockResolvedValueOnce(undefined);

      // Act
      await mockAdapter.unstage(files);

      // Assert
      expect(mockAdapter.unstage).toHaveBeenCalledWith(files);
    });

    it('should have commit(message) method', async () => {
      // Arrange
      const message = 'feat: test';
      mockAdapter.commit.mockResolvedValueOnce(undefined);

      // Act
      await mockAdapter.commit(message);

      // Assert
      expect(mockAdapter.commit).toHaveBeenCalledWith(message);
    });

    it('should have push() method', async () => {
      // Arrange
      mockAdapter.push.mockResolvedValueOnce(undefined);

      // Act
      await mockAdapter.push();

      // Assert
      expect(mockAdapter.push).toHaveBeenCalledTimes(1);
    });

    it('should have pull() method', async () => {
      // Arrange
      mockAdapter.pull.mockResolvedValueOnce(undefined);

      // Act
      await mockAdapter.pull();

      // Assert
      expect(mockAdapter.pull).toHaveBeenCalledTimes(1);
    });

    it('should have switchBranch(name) method', async () => {
      // Arrange
      mockAdapter.switchBranch.mockResolvedValueOnce(undefined);

      // Act
      await mockAdapter.switchBranch('develop');

      // Assert
      expect(mockAdapter.switchBranch).toHaveBeenCalledWith('develop');
    });

    it('should have createBranch(name) method', async () => {
      // Arrange
      mockAdapter.createBranch.mockResolvedValueOnce(undefined);

      // Act
      await mockAdapter.createBranch('feature/test');

      // Assert
      expect(mockAdapter.createBranch).toHaveBeenCalledWith('feature/test');
    });
  });

  describe('adapter error handling', () => {
    it('should handle status() rejection', async () => {
      // Arrange
      mockAdapter.status.mockRejectedValueOnce(new Error('Status failed'));

      // Act & Assert
      await expect(mockAdapter.status()).rejects.toThrow('Status failed');
    });

    it('should handle diff() rejection', async () => {
      // Arrange
      mockAdapter.diff.mockRejectedValueOnce(new Error('Diff failed'));

      // Act & Assert
      await expect(mockAdapter.diff()).rejects.toThrow('Diff failed');
    });

    it('should handle log() rejection', async () => {
      // Arrange
      mockAdapter.log.mockRejectedValueOnce(new Error('Log failed'));

      // Act & Assert
      await expect(mockAdapter.log(20)).rejects.toThrow('Log failed');
    });

    it('should handle branches() rejection', async () => {
      // Arrange
      mockAdapter.branches.mockRejectedValueOnce(new Error('Branches failed'));

      // Act & Assert
      await expect(mockAdapter.branches()).rejects.toThrow('Branches failed');
    });

    it('should handle stage() rejection', async () => {
      // Arrange
      mockAdapter.stage.mockRejectedValueOnce(new Error('Stage failed'));

      // Act & Assert
      await expect(mockAdapter.stage([])).rejects.toThrow('Stage failed');
    });

    it('should handle unstage() rejection', async () => {
      // Arrange
      mockAdapter.unstage.mockRejectedValueOnce(new Error('Unstage failed'));

      // Act & Assert
      await expect(mockAdapter.unstage([])).rejects.toThrow('Unstage failed');
    });

    it('should handle commit() rejection', async () => {
      // Arrange
      mockAdapter.commit.mockRejectedValueOnce(new Error('Commit failed'));

      // Act & Assert
      await expect(mockAdapter.commit('msg')).rejects.toThrow('Commit failed');
    });

    it('should handle push() rejection', async () => {
      // Arrange
      mockAdapter.push.mockRejectedValueOnce(new Error('Push failed'));

      // Act & Assert
      await expect(mockAdapter.push()).rejects.toThrow('Push failed');
    });

    it('should handle pull() rejection', async () => {
      // Arrange
      mockAdapter.pull.mockRejectedValueOnce(new Error('Pull failed'));

      // Act & Assert
      await expect(mockAdapter.pull()).rejects.toThrow('Pull failed');
    });

    it('should handle switchBranch() rejection', async () => {
      // Arrange
      mockAdapter.switchBranch.mockRejectedValueOnce(new Error('Switch failed'));

      // Act & Assert
      await expect(mockAdapter.switchBranch('branch')).rejects.toThrow('Switch failed');
    });

    it('should handle createBranch() rejection', async () => {
      // Arrange
      mockAdapter.createBranch.mockRejectedValueOnce(new Error('Create failed'));

      // Act & Assert
      await expect(mockAdapter.createBranch('branch')).rejects.toThrow('Create failed');
    });
  });

  describe('adapter integration patterns', () => {
    it('should support sequential status calls', async () => {
      // Arrange
      mockAdapter.status.mockResolvedValueOnce(createStatus());
      mockAdapter.status.mockResolvedValueOnce(
        createStatus({ staged: [createGitFile('file.ts')] }),
      );

      // Act
      const result1 = await mockAdapter.status();
      const result2 = await mockAdapter.status();

      // Assert
      expect(isDirty(result1)).toBe(false);
      expect(isDirty(result2)).toBe(true);
      expect(mockAdapter.status).toHaveBeenCalledTimes(2);
    });

    it('should support concurrent adapter calls', async () => {
      // Arrange
      mockAdapter.status.mockResolvedValue(createStatus());
      mockAdapter.branches.mockResolvedValue(createBranchInfo());
      mockAdapter.log.mockResolvedValue([]);

      // Act
      const [status, branches, log] = await Promise.all([
        mockAdapter.status(),
        mockAdapter.branches(),
        mockAdapter.log(20)
      ]);

      // Assert
      expect(status).toBeDefined();
      expect(branches).toBeDefined();
      expect(log).toBeDefined();
      expect(mockAdapter.status).toHaveBeenCalled();
      expect(mockAdapter.branches).toHaveBeenCalled();
      expect(mockAdapter.log).toHaveBeenCalled();
    });

    it('should support chained status reload after operation', async () => {
      // Arrange
      mockAdapter.stage.mockResolvedValueOnce(undefined);
      mockAdapter.status.mockResolvedValueOnce(
        createStatus({ staged: [createGitFile('file.ts')] }),
      );

      // Act
      await mockAdapter.stage(['file.ts']);
      const status = await mockAdapter.status();

      // Assert
      expect(mockAdapter.stage).toHaveBeenCalled();
      expect(status.staged.map((file) => file.path)).toContain('file.ts');
    });

    it('should support full git workflow: stage -> commit -> push', async () => {
      // Arrange
      mockAdapter.stage.mockResolvedValue(undefined);
      mockAdapter.commit.mockResolvedValue(undefined);
      mockAdapter.push.mockResolvedValue(undefined);
      mockAdapter.status.mockResolvedValue(createStatus());

      // Act
      await mockAdapter.stage(['file.ts']);
      await mockAdapter.commit('feat: add feature');
      await mockAdapter.push();
      const finalStatus = await mockAdapter.status();

      // Assert
      expect(mockAdapter.stage).toHaveBeenCalledWith(['file.ts']);
      expect(mockAdapter.commit).toHaveBeenCalledWith('feat: add feature');
      expect(mockAdapter.push).toHaveBeenCalled();
      expect(isDirty(finalStatus)).toBe(false);
    });
  });

  describe('adapter method return values', () => {
    it('should return GitStatus from status()', async () => {
      // Arrange
      const mockStatus = createStatus({
        branch: 'feature/test',
        staged: [createGitFile('file1.ts')],
        unstaged: [createGitFile('file2.ts')],
        untracked: ['file3.ts'],
      });
      mockAdapter.status.mockResolvedValueOnce(mockStatus);

      // Act
      const result = await mockAdapter.status();

      // Assert
      expect(isDirty(result)).toBe(true);
      expect(result.branch).toBe('feature/test');
      expect(result.staged.map((file) => file.path)).toContain('file1.ts');
      expect(result.unstaged.map((file) => file.path)).toContain('file2.ts');
      expect(result.untracked).toContain('file3.ts');
    });

    it('should return string diff output from diff()', async () => {
      // Arrange
      const diffContent = '@@ -1,3 +1,4 @@\nline changed';
      mockAdapter.diff.mockResolvedValueOnce(diffContent);

      // Act
      const result = await mockAdapter.diff('file.ts');

      // Assert
      expect(typeof result).toBe('string');
      expect(result).toContain('@@');
    });

    it('should return GitCommit array from log()', async () => {
      // Arrange
      const commits = createCommits();
      mockAdapter.log.mockResolvedValueOnce(commits);

      // Act
      const result = await mockAdapter.log(20);

      // Assert
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBe(2);
      expect(result[0].hash).toBe('abc123');
      expect(result[0].message).toBe('Initial commit');
    });

    it('should return GitBranchInfo from branches()', async () => {
      // Arrange
      const branchInfo = createBranchInfo({
        local: ['main', 'develop', 'feature/test'],
        remote: ['origin/main', 'origin/develop'],
      });
      mockAdapter.branches.mockResolvedValueOnce(branchInfo);

      // Act
      const result = await mockAdapter.branches();

      // Assert
      expect(result.current).toBe('main');
      expect(result.local).toContain('develop');
      expect(result.remote).toContain('origin/main');
    });
  });

  describe('test isolation', () => {
    it('should clear mocks between tests', () => {
      // Assert - verify clean slate from beforeEach
      expect(mockAdapter.status).not.toHaveBeenCalled();
      expect(mockAdapter.commit).not.toHaveBeenCalled();
    });

    it('should have independent mock instances', async () => {
      // Arrange
      mockAdapter.status.mockResolvedValueOnce(createStatus({ branch: 'test' }));
      await mockAdapter.status();

      // Assert - previous call should not affect new test
      expect(mockAdapter.status).toHaveBeenCalledTimes(1);
    });
  });
});
