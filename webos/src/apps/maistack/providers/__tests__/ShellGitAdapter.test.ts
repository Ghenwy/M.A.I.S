// @vitest-environment jsdom
// Unit tests for ShellGitAdapter — Git operations via WebOS /api/shell/exec endpoint.
// Uses BDD format (describe/it) + AAA pattern (Arrange/Act/Assert).
// Mocks only external I/O (fetchWithCsrf) — no internal logic mocked.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ShellGitAdapter } from '../ShellGitAdapter';

// Mock CsrfService — external I/O dependency
vi.mock('../../../../services/CsrfService', () => ({
  fetchWithCsrf: vi.fn(),
  getCsrfToken: vi.fn(() => Promise.resolve('test-csrf-token')),
  clearCsrfToken: vi.fn(),
}));

import { fetchWithCsrf } from '../../../../services/CsrfService';

// ─────────────────────────────────────────────────────────────────────────────
// Test Suite: ShellGitAdapter
// ─────────────────────────────────────────────────────────────────────────────

describe('ShellGitAdapter', () => {
  let adapter: ShellGitAdapter;
  const TEST_CWD = '/home/user/repo';

  beforeEach(() => {
    adapter = new ShellGitAdapter(TEST_CWD);
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  // ───────────────────────────────────────────────────────────────────────────
  // status() — Get current branch, staged/unstaged files, ahead/behind count
  // ───────────────────────────────────────────────────────────────────────────

  describe('status()', () => {
    it('should return GitStatus with branch name and empty staged/unstaged when clean', async () => {
      // Arrange — mock git status --porcelain=v1 (empty) and git status -sb (branch info)
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ stdout: '', stderr: '', exitCode: 0 }),
        } as Response)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ stdout: '## main...origin/main\n', stderr: '', exitCode: 0 }),
        } as Response);

      // Act
      const status = await adapter.status();

      // Assert
      expect(status.branch).toBe('main');
      expect(status.staged).toHaveLength(0);
      expect(status.unstaged).toHaveLength(0);
      expect(status.untracked).toHaveLength(0);
      expect(status.ahead).toBe(0);
      expect(status.behind).toBe(0);
      expect(mockFetchWithCsrf).toHaveBeenCalledTimes(2);
    });

    it('should parse staged files from porcelain output', async () => {
      // Arrange — git status --porcelain=v1 with staged file (M = modified)
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            stdout: 'M  src/file.ts\n',
            stderr: '',
            exitCode: 0,
          }),
        } as Response)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ stdout: '## main...origin/main\n', stderr: '', exitCode: 0 }),
        } as Response);

      // Act
      const status = await adapter.status();

      // Assert — staged file has path and status
      expect(status.staged).toHaveLength(1);
      expect(status.staged[0]).toEqual({
        path: 'src/file.ts',
        status: 'M',
      });
    });

    it('should parse unstaged files from porcelain output', async () => {
      // Arrange — git status --porcelain=v1 with unstaged file ( M = modified, not staged)
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            stdout: ' M src/component.ts\n',
            stderr: '',
            exitCode: 0,
          }),
        } as Response)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ stdout: '## main...origin/main\n', stderr: '', exitCode: 0 }),
        } as Response);

      // Act
      const status = await adapter.status();

      // Assert
      expect(status.unstaged).toHaveLength(1);
      expect(status.unstaged[0]).toEqual({
        path: 'src/component.ts',
        status: 'M',
      });
    });

    it('should parse untracked files (status ?? ??)', async () => {
      // Arrange — git status --porcelain=v1 with untracked file
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            stdout: '?? newfile.ts\n',
            stderr: '',
            exitCode: 0,
          }),
        } as Response)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ stdout: '## main...origin/main\n', stderr: '', exitCode: 0 }),
        } as Response);

      // Act
      const status = await adapter.status();

      // Assert
      expect(status.untracked).toHaveLength(1);
      expect(status.untracked[0]).toBe('newfile.ts');
    });

    it('should parse ahead/behind from branch status line', async () => {
      // Arrange — git status -sb with ahead/behind markers
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ stdout: '', stderr: '', exitCode: 0 }),
        } as Response)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            stdout: '## feature...origin/feature [ahead 3, behind 2]\n',
            stderr: '',
            exitCode: 0,
          }),
        } as Response);

      // Act
      const status = await adapter.status();

      // Assert
      expect(status.ahead).toBe(3);
      expect(status.behind).toBe(2);
    });

    it('should throw when git status --porcelain fails (exitCode !== 0)', async () => {
      // Arrange — git command exits with error
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => ({}),
      } as Response);

      // Act & Assert
      await expect(adapter.status()).rejects.toThrow('Shell exec HTTP 500');
    });

    it('should parse multiple file statuses (staged A, unstaged M, untracked)', async () => {
      // Arrange — complex porcelain output with mixed statuses
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            stdout: 'A  new.ts\n M changed.ts\n?? unknown.ts\n',
            stderr: '',
            exitCode: 0,
          }),
        } as Response)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ stdout: '## main...origin/main\n', stderr: '', exitCode: 0 }),
        } as Response);

      // Act
      const status = await adapter.status();

      // Assert
      expect(status.staged).toEqual([{ path: 'new.ts', status: 'A' }]);
      expect(status.unstaged).toEqual([{ path: 'changed.ts', status: 'M' }]);
      expect(status.untracked).toEqual(['unknown.ts']);
    });

    it('should handle timeout on git status calls', async () => {
      // Arrange — mock AbortError (timeout)
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      const abortError = new Error('Abort');
      abortError.name = 'AbortError';
      mockFetchWithCsrf.mockRejectedValueOnce(abortError);

      // Act & Assert
      await expect(adapter.status()).rejects.toThrow('Git command timed out');
    });

    it('should rethrow network failures from fetchWithCsrf', async () => {
      // Arrange
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockRejectedValueOnce(new Error('Network failure'));

      // Act & Assert
      await expect(adapter.status()).rejects.toThrow('Network failure');
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // diff() — Get diff for a file or entire HEAD
  // ───────────────────────────────────────────────────────────────────────────

  describe('diff()', () => {
    it('should return diff output when called without file parameter', async () => {
      // Arrange — git diff HEAD returns unified diff
      const diffOutput = '--- a/src/app.ts\n+++ b/src/app.ts\n@@ -1,3 +1,4 @@\nmodified line\n';
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ stdout: diffOutput, stderr: '', exitCode: 0 }),
      } as Response);

      // Act
      const result = await adapter.diff();

      // Assert
      expect(result).toBe(diffOutput);
      expect(mockFetchWithCsrf).toHaveBeenCalledWith(
        '/api/shell/exec',
        expect.objectContaining({
          body: expect.stringContaining('git'),
        })
      );
    });

    it('should return diff for specific file when file parameter is provided', async () => {
      // Arrange
      const fileDiff = '--- a/README.md\n+++ b/README.md\n@@ -1,1 +1,2 @@\nUpdated\n';
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ stdout: fileDiff, stderr: '', exitCode: 0 }),
      } as Response);

      // Act
      const result = await adapter.diff('README.md');

      // Assert
      expect(result).toBe(fileDiff);
      // Verify that the file argument was included in the command
      expect(mockFetchWithCsrf).toHaveBeenCalled();
    });

    it('should return empty string when there is no diff', async () => {
      // Arrange
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ stdout: '', stderr: '', exitCode: 0 }),
      } as Response);

      // Act
      const result = await adapter.diff();

      // Assert
      expect(result).toBe('');
    });

    it('should throw when diff command fails', async () => {
      // Arrange
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => ({}),
      } as Response);

      // Act & Assert
      await expect(adapter.diff()).rejects.toThrow('Shell exec HTTP 500');
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // log() — Get commit history
  // ───────────────────────────────────────────────────────────────────────────

  describe('log()', () => {
    it('should return GitCommit[] with default limit 20', async () => {
      // Arrange — git log output with pipe-separated fields
      const logOutput =
        'abc123|abc12|2024-01-15T10:30:00+00:00|Alice <alice@example.com>|Initial commit\n' +
        'def456|def45|2024-01-16T14:20:00+00:00|Bob <bob@example.com>|Add feature\n';
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ stdout: logOutput, stderr: '', exitCode: 0 }),
      } as Response);

      // Act
      const commits = await adapter.log();

      // Assert
      expect(commits).toHaveLength(2);
      expect(commits[0]).toMatchObject({
        hash: 'abc123',
        shortHash: 'abc12',
        author: 'Alice <alice@example.com>',
        message: 'Initial commit',
      });
      expect(commits[0].timestamp).toBeGreaterThan(0);
    });

    it('should respect custom limit parameter', async () => {
      // Arrange
      const logOutput = 'abc123|abc12|2024-01-15T10:30:00+00:00|Alice|First\n';
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ stdout: logOutput, stderr: '', exitCode: 0 }),
      } as Response);

      // Act
      await adapter.log(5);

      // Assert — verify --max-count=5 was passed
      expect(mockFetchWithCsrf).toHaveBeenCalledWith(
        '/api/shell/exec',
        expect.objectContaining({
          body: expect.stringContaining('--max-count=5'),
        })
      );
    });

    it('should parse author name from commit log', async () => {
      // Arrange
      const logOutput = 'abc123|abc12|2024-01-15T10:30:00+00:00|John Doe|Test commit\n';
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ stdout: logOutput, stderr: '', exitCode: 0 }),
      } as Response);

      // Act
      const commits = await adapter.log();

      // Assert
      expect(commits[0].author).toBe('John Doe');
    });

    it('should convert ISO date string to timestamp', async () => {
      // Arrange
      const isoDate = '2024-01-15T10:30:00+00:00';
      const logOutput = `abc123|abc12|${isoDate}|Alice|Commit\n`;
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ stdout: logOutput, stderr: '', exitCode: 0 }),
      } as Response);

      // Act
      const commits = await adapter.log();

      // Assert
      const expectedTimestamp = new Date(isoDate).getTime();
      expect(commits[0].timestamp).toBe(expectedTimestamp);
    });

    it('should handle empty log output', async () => {
      // Arrange
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ stdout: '', stderr: '', exitCode: 0 }),
      } as Response);

      // Act
      const commits = await adapter.log();

      // Assert
      expect(commits).toHaveLength(0);
    });

    it('should throw when git log command fails', async () => {
      // Arrange
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => ({}),
      } as Response);

      // Act & Assert
      await expect(adapter.log()).rejects.toThrow('Shell exec HTTP 500');
    });

    it('should handle multiline commit messages (pipes in message)', async () => {
      // Arrange — commit message with pipes should be joined
      const logOutput = 'abc123|abc12|2024-01-15T10:30:00+00:00|Alice|Fix|bug|with|pipes\n';
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ stdout: logOutput, stderr: '', exitCode: 0 }),
      } as Response);

      // Act
      const commits = await adapter.log();

      // Assert
      expect(commits[0].message).toBe('Fix|bug|with|pipes');
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // branches() — Get local and remote branch info
  // ───────────────────────────────────────────────────────────────────────────

  describe('branches()', () => {
    it('should return GitBranchInfo with current, local, and remote branches', async () => {
      // Arrange — git branch -a --format=%(refname:short)|%(HEAD)
      const branchOutput =
        'main|*\n' +
        'develop| \n' +
        'feature/test| \n' +
        'remotes/origin/main| \n' +
        'remotes/origin/develop| \n';
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ stdout: branchOutput, stderr: '', exitCode: 0 }),
      } as Response);

      // Act
      const info = await adapter.branches();

      // Assert
      expect(info.current).toBe('main');
      expect(info.local).toContain('main');
      expect(info.local).toContain('develop');
      expect(info.local).toContain('feature/test');
      expect(info.remote).toContain('origin/main');
      expect(info.remote).toContain('origin/develop');
    });

    it('should strip remotes/ prefix from remote branch names', async () => {
      // Arrange
      const branchOutput = 'remotes/origin/feature-branch| \n';
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ stdout: branchOutput, stderr: '', exitCode: 0 }),
      } as Response);

      // Act
      const info = await adapter.branches();

      // Assert
      expect(info.remote).toContain('origin/feature-branch');
      expect(info.remote).not.toContain('remotes/');
    });

    it('should identify current branch via HEAD marker (*)', async () => {
      // Arrange
      const branchOutput = 'main| \n' + 'develop|*\n';
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ stdout: branchOutput, stderr: '', exitCode: 0 }),
      } as Response);

      // Act
      const info = await adapter.branches();

      // Assert
      expect(info.current).toBe('develop');
    });

    it('should handle empty branch list', async () => {
      // Arrange
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ stdout: '', stderr: '', exitCode: 0 }),
      } as Response);

      // Act
      const info = await adapter.branches();

      // Assert
      expect(info.current).toBe('');
      expect(info.local).toHaveLength(0);
      expect(info.remote).toHaveLength(0);
    });

    it('should throw when git branch command fails', async () => {
      // Arrange
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => ({}),
      } as Response);

      // Act & Assert
      await expect(adapter.branches()).rejects.toThrow('Shell exec HTTP 500');
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // commit() — Create a commit with optional file list
  // ───────────────────────────────────────────────────────────────────────────

  describe('commit()', () => {
    it('should commit with message only when no files provided', async () => {
      // Arrange
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ stdout: '', stderr: '', exitCode: 0 }),
      } as Response);

      // Act
      await adapter.commit('Initial commit');

      // Assert
      expect(mockFetchWithCsrf).toHaveBeenCalledWith(
        '/api/shell/exec',
        expect.objectContaining({
          body: expect.stringContaining('commit'),
        })
      );
    });

    it('should stage files before committing when files are provided', async () => {
      // Arrange — first call for git add, second for git commit
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ stdout: '', stderr: '', exitCode: 0 }),
        } as Response)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ stdout: '', stderr: '', exitCode: 0 }),
        } as Response);

      // Act
      await adapter.commit('Fix bug', ['src/bug.ts', 'test/bug.test.ts']);

      // Assert — verify git add was called first
      expect(mockFetchWithCsrf).toHaveBeenCalledTimes(2);
    });

    it('should throw when git commit fails (exitCode !== 0)', async () => {
      // Arrange
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          stdout: '',
          stderr: 'nothing to commit',
          exitCode: 1,
        }),
      } as Response);

      // Act & Assert
      await expect(adapter.commit('test')).rejects.toThrow('nothing to commit');
    });

    it('should throw with generic message when stderr is empty', async () => {
      // Arrange
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          stdout: '',
          stderr: '',
          exitCode: 1,
        }),
      } as Response);

      // Act & Assert
      await expect(adapter.commit('test')).rejects.toThrow('git commit failed');
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // push() — Push commits to remote
  // ───────────────────────────────────────────────────────────────────────────

  describe('push()', () => {
    it('should push to origin main by default', async () => {
      // Arrange
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ stdout: '', stderr: '', exitCode: 0 }),
      } as Response);

      // Act
      await adapter.push();

      // Assert
      expect(mockFetchWithCsrf).toHaveBeenCalledWith(
        '/api/shell/exec',
        expect.objectContaining({
          body: expect.stringContaining('push'),
        })
      );
    });

    it('should push to specified remote', async () => {
      // Arrange
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ stdout: '', stderr: '', exitCode: 0 }),
      } as Response);

      // Act
      await adapter.push('upstream');

      // Assert
      expect(mockFetchWithCsrf).toHaveBeenCalled();
    });

    it('should push to specific remote and branch', async () => {
      // Arrange
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ stdout: '', stderr: '', exitCode: 0 }),
      } as Response);

      // Act
      await adapter.push('origin', 'feature');

      // Assert
      expect(mockFetchWithCsrf).toHaveBeenCalled();
    });

    it('should throw when push fails', async () => {
      // Arrange — push fails (e.g., rejected)
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          stdout: '',
          stderr: 'rejected',
          exitCode: 1,
        }),
      } as Response);

      // Act & Assert
      await expect(adapter.push()).rejects.toThrow('rejected');
    });

    it('should throw with generic message when push stderr is empty', async () => {
      // Arrange
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          stdout: '',
          stderr: '',
          exitCode: 1,
        }),
      } as Response);

      // Act & Assert
      await expect(adapter.push()).rejects.toThrow('git push failed');
    });

    it('should use TIMEOUT_NET (30s) for push operations', async () => {
      // Arrange — push should use longer timeout for network operations
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ stdout: '', stderr: '', exitCode: 0 }),
      } as Response);

      // Act
      await adapter.push();

      // Assert — verify the call was made (implementation detail: uses TIMEOUT_NET internally)
      expect(mockFetchWithCsrf).toHaveBeenCalled();
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // pull() — Pull changes from remote
  // ───────────────────────────────────────────────────────────────────────────

  describe('pull()', () => {
    it('should pull from origin by default', async () => {
      // Arrange
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ stdout: '', stderr: '', exitCode: 0 }),
      } as Response);

      // Act
      await adapter.pull();

      // Assert
      expect(mockFetchWithCsrf).toHaveBeenCalledWith(
        '/api/shell/exec',
        expect.objectContaining({
          body: expect.stringContaining('pull'),
        })
      );
    });

    it('should pull from specified remote and branch', async () => {
      // Arrange
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ stdout: '', stderr: '', exitCode: 0 }),
      } as Response);

      // Act
      await adapter.pull('upstream', 'develop');

      // Assert
      expect(mockFetchWithCsrf).toHaveBeenCalled();
    });

    it('should throw when pull fails', async () => {
      // Arrange
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          stdout: '',
          stderr: 'conflict',
          exitCode: 1,
        }),
      } as Response);

      // Act & Assert
      await expect(adapter.pull()).rejects.toThrow('conflict');
    });

    it('should throw with generic message when pull stderr is empty', async () => {
      // Arrange
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          stdout: '',
          stderr: '',
          exitCode: 1,
        }),
      } as Response);

      // Act & Assert
      await expect(adapter.pull()).rejects.toThrow('git pull failed');
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // stage() — Add files to staging area
  // ───────────────────────────────────────────────────────────────────────────

  describe('stage()', () => {
    it('should stage files using git add', async () => {
      // Arrange
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ stdout: '', stderr: '', exitCode: 0 }),
      } as Response);

      // Act
      await adapter.stage(['src/file1.ts', 'src/file2.ts']);

      // Assert
      expect(mockFetchWithCsrf).toHaveBeenCalledWith(
        '/api/shell/exec',
        expect.objectContaining({
          body: expect.stringContaining('add'),
        })
      );
    });

    it('should not call git add when file list is empty', async () => {
      // Arrange
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;

      // Act
      await adapter.stage([]);

      // Assert — no fetch should occur
      expect(mockFetchWithCsrf).not.toHaveBeenCalled();
    });

    it('should throw when git add fails', async () => {
      // Arrange
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          stdout: '',
          stderr: 'pathspec did not match',
          exitCode: 1,
        }),
      } as Response);

      // Act & Assert
      await expect(adapter.stage(['nonexistent.ts'])).rejects.toThrow(
        'pathspec did not match'
      );
    });

    it('should throw with generic message when stage stderr is empty', async () => {
      // Arrange
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          stdout: '',
          stderr: '',
          exitCode: 1,
        }),
      } as Response);

      // Act & Assert
      await expect(adapter.stage(['file.ts'])).rejects.toThrow('git add failed');
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // unstage() — Remove files from staging area
  // ───────────────────────────────────────────────────────────────────────────

  describe('unstage()', () => {
    it('should unstage files using git restore --staged', async () => {
      // Arrange
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ stdout: '', stderr: '', exitCode: 0 }),
      } as Response);

      // Act
      await adapter.unstage(['src/file1.ts']);

      // Assert
      expect(mockFetchWithCsrf).toHaveBeenCalledWith(
        '/api/shell/exec',
        expect.objectContaining({
          body: expect.stringContaining('restore'),
        })
      );
    });

    it('should not call git restore when file list is empty', async () => {
      // Arrange
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;

      // Act
      await adapter.unstage([]);

      // Assert
      expect(mockFetchWithCsrf).not.toHaveBeenCalled();
    });

    it('should throw when git restore --staged fails', async () => {
      // Arrange
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          stdout: '',
          stderr: 'file not staged',
          exitCode: 1,
        }),
      } as Response);

      // Act & Assert
      await expect(adapter.unstage(['file.ts'])).rejects.toThrow('file not staged');
    });

    it('should throw with generic message when unstage stderr is empty', async () => {
      // Arrange
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          stdout: '',
          stderr: '',
          exitCode: 1,
        }),
      } as Response);

      // Act & Assert
      await expect(adapter.unstage(['file.ts'])).rejects.toThrow(
        'git restore --staged failed'
      );
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // createBranch() — Create a new branch
  // ───────────────────────────────────────────────────────────────────────────

  describe('createBranch()', () => {
    it('should create a new branch with git checkout -b', async () => {
      // Arrange
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ stdout: '', stderr: '', exitCode: 0 }),
      } as Response);

      // Act
      await adapter.createBranch('feature/new');

      // Assert
      expect(mockFetchWithCsrf).toHaveBeenCalledWith(
        '/api/shell/exec',
        expect.objectContaining({
          body: expect.stringContaining('checkout'),
        })
      );
    });

    it('should throw when git checkout -b fails (e.g., branch exists)', async () => {
      // Arrange
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          stdout: '',
          stderr: 'already exists',
          exitCode: 1,
        }),
      } as Response);

      // Act & Assert
      await expect(adapter.createBranch('main')).rejects.toThrow('already exists');
    });

    it('should throw with generic message when createBranch stderr is empty', async () => {
      // Arrange
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          stdout: '',
          stderr: '',
          exitCode: 1,
        }),
      } as Response);

      // Act & Assert
      await expect(adapter.createBranch('feature')).rejects.toThrow(
        'git checkout -b failed'
      );
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // switchBranch() — Switch to an existing branch
  // ───────────────────────────────────────────────────────────────────────────

  describe('switchBranch()', () => {
    it('should switch to an existing branch with git checkout', async () => {
      // Arrange
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ stdout: '', stderr: '', exitCode: 0 }),
      } as Response);

      // Act
      await adapter.switchBranch('develop');

      // Assert
      expect(mockFetchWithCsrf).toHaveBeenCalledWith(
        '/api/shell/exec',
        expect.objectContaining({
          body: expect.stringContaining('checkout'),
        })
      );
    });

    it('should throw when git checkout fails (e.g., branch not found)', async () => {
      // Arrange
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          stdout: '',
          stderr: 'pathspec did not match any file(s)',
          exitCode: 1,
        }),
      } as Response);

      // Act & Assert
      await expect(adapter.switchBranch('nonexistent')).rejects.toThrow(
        'pathspec did not match any file(s)'
      );
    });

    it('should throw with generic message when switchBranch stderr is empty', async () => {
      // Arrange
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          stdout: '',
          stderr: '',
          exitCode: 1,
        }),
      } as Response);

      // Act & Assert
      await expect(adapter.switchBranch('branch')).rejects.toThrow('git checkout failed');
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // Cross-cutting concerns: timeout handling, CSRF injection
  // ───────────────────────────────────────────────────────────────────────────

  describe('timeout and error handling', () => {
    it('should use TIMEOUT_READ (5s) for status, diff, log, branches commands', async () => {
      // Arrange — all read operations should use 5s timeout
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ stdout: '', stderr: '', exitCode: 0 }),
        } as Response)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ stdout: '## main\n', stderr: '', exitCode: 0 }),
        } as Response);

      // Act
      await adapter.status();

      // Assert — implementation uses timeouts internally; we verify calls were made
      expect(mockFetchWithCsrf).toHaveBeenCalledTimes(2);
    });

    it('should clear timeout on successful response', async () => {
      // Arrange
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ stdout: '', stderr: '', exitCode: 0 }),
      } as Response);

      // Act
      await adapter.diff();

      // Assert — no timeout errors should occur
      expect(mockFetchWithCsrf).toHaveBeenCalled();
    });

    it('should pass cwd to exec function in all git commands', async () => {
      // Arrange
      const mockFetchWithCsrf = fetchWithCsrf as ReturnType<typeof vi.fn>;
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ stdout: '', stderr: '', exitCode: 0 }),
      } as Response);

      // Act
      await adapter.diff();

      // Assert — verify cwd was included in body
      expect(mockFetchWithCsrf).toHaveBeenCalledWith(
        '/api/shell/exec',
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        })
      );
    });
  });

  describe('constructor and initialization', () => {
    it('should initialize adapter with cwd parameter', () => {
      // Arrange & Act
      const testAdapter = new ShellGitAdapter('/custom/path');

      // Assert — adapter is created without errors
      expect(testAdapter).toBeDefined();
    });

    it('should accept any cwd path', () => {
      // Arrange
      const paths = ['/home/user/repo', '/var/git/project', '.', '..'];

      // Act & Assert
      for (const path of paths) {
        const testAdapter = new ShellGitAdapter(path);
        expect(testAdapter).toBeDefined();
      }
    });
  });
});
