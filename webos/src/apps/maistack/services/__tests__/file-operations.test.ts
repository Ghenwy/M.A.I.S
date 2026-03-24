/**
 * Unit tests for file-operations.ts
 * Tests: path utilities, file operations (create, delete, rename, copy, paste), clipboard management
 * Mocks fetchWithCsrf for all network calls
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  createFile,
  createFolder,
  deleteItem,
  renameItem,
  copyItem,
  pasteItem,
  copyPathToClipboard,
  setClipboard,
  getClipboard,
  clearClipboard,
} from '../file-operations';

// Mock the CsrfService
vi.mock('../../../../services/CsrfService', () => ({
  fetchWithCsrf: vi.fn(),
}));

import { fetchWithCsrf } from '../../../../services/CsrfService';

describe('file-operations', () => {
  function expectPresent<T>(value: T | null | undefined, label: string): T {
    expect(value, label).not.toBeNull();
    expect(value, label).not.toBeUndefined();
    return value as T;
  }

  function expectClipboardEntry() {
    return expectPresent(getClipboard(), 'Expected clipboard entry');
  }

  function expectFetchCall(index = 0): [string, RequestInit] {
    const call = expectPresent(
      vi.mocked(fetchWithCsrf).mock.calls[index],
      `Expected fetchWithCsrf call at index ${index}`,
    );
    const requestInit = expectPresent(call[1], 'Expected RequestInit for fetchWithCsrf call');
    return [call[0] as string, requestInit as RequestInit];
  }

  beforeEach(() => {
    // Clear mocks and clipboard before each test
    vi.clearAllMocks();
    clearClipboard();
  });

  afterEach(() => {
    vi.clearAllMocks();
    clearClipboard();
  });

  // ============================================================================
  // createFile Tests
  // ============================================================================
  describe('createFile', () => {
    it('should create file with success response', async () => {
      // Arrange
      vi.mocked(fetchWithCsrf).mockResolvedValue({
        ok: true,
        json: async () => ({}),
      } as Response);

      // Act
      const result = await createFile('/home', 'test.txt');

      // Assert
      expect(result.ok).toBe(true);
      expect(result.error).toBeUndefined();
      expect(fetchWithCsrf).toHaveBeenCalledWith('/api/fs/write', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: '/home/test.txt', content: '' }),
      });
    });

    it('should create file with directory ending in slash', async () => {
      // Arrange
      vi.mocked(fetchWithCsrf).mockResolvedValue({
        ok: true,
        json: async () => ({}),
      } as Response);

      // Act
      const result = await createFile('/home/', 'doc.md');

      // Assert
      expect(result.ok).toBe(true);
      expect(fetchWithCsrf).toHaveBeenCalledWith(
        '/api/fs/write',
        expect.objectContaining({
          body: JSON.stringify({ path: '/home/doc.md', content: '' }),
        }),
      );
    });

    it('should handle server error response', async () => {
      // Arrange
      vi.mocked(fetchWithCsrf).mockResolvedValue({
        ok: false,
        status: 400,
        json: async () => ({ error: { message: 'Invalid path' } }),
      } as Response);

      // Act
      const result = await createFile('/home', 'test.txt');

      // Assert
      expect(result.ok).toBe(false);
      expect(result.error).toBe('Invalid path');
    });

    it('should handle server error without JSON body', async () => {
      // Arrange
      vi.mocked(fetchWithCsrf).mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => {
          throw new Error('Not JSON');
        },
      } as unknown as Response);

      // Act
      const result = await createFile('/home', 'test.txt');

      // Assert
      expect(result.ok).toBe(false);
      expect(result.error).toBe('HTTP 500');
    });

    it('should handle network error', async () => {
      // Arrange
      vi.mocked(fetchWithCsrf).mockRejectedValue(new Error('Network timeout'));

      // Act
      const result = await createFile('/home', 'test.txt');

      // Assert
      expect(result.ok).toBe(false);
      expect(result.error).toBe('Network timeout');
    });
  });

  // ============================================================================
  // createFolder Tests
  // ============================================================================
  describe('createFolder', () => {
    it('should create folder with success response', async () => {
      // Arrange
      vi.mocked(fetchWithCsrf).mockResolvedValue({
        ok: true,
        json: async () => ({}),
      } as Response);

      // Act
      const result = await createFolder('/home', 'newfolder');

      // Assert
      expect(result.ok).toBe(true);
      expect(fetchWithCsrf).toHaveBeenCalledWith('/api/fs/mkdir', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: '/home/newfolder' }),
      });
    });

    it('should handle folder creation error', async () => {
      // Arrange
      vi.mocked(fetchWithCsrf).mockResolvedValue({
        ok: false,
        status: 409,
        json: async () => ({ error: { message: 'Folder already exists' } }),
      } as Response);

      // Act
      const result = await createFolder('/home', 'existing');

      // Assert
      expect(result.ok).toBe(false);
      expect(result.error).toBe('Folder already exists');
    });
  });

  // ============================================================================
  // deleteItem Tests
  // ============================================================================
  describe('deleteItem', () => {
    it('should delete item with success', async () => {
      // Arrange
      vi.mocked(fetchWithCsrf).mockResolvedValue({
        ok: true,
        json: async () => ({}),
      } as Response);

      // Act
      const result = await deleteItem('/home/file.txt');

      // Assert
      expect(result.ok).toBe(true);
      expect(fetchWithCsrf).toHaveBeenCalledWith('/api/fs/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: '/home/file.txt' }),
      });
    });

    it('should handle delete error (file not found)', async () => {
      // Arrange
      vi.mocked(fetchWithCsrf).mockResolvedValue({
        ok: false,
        status: 404,
        json: async () => ({ error: { message: 'File not found' } }),
      } as Response);

      // Act
      const result = await deleteItem('/nonexistent/file.txt');

      // Assert
      expect(result.ok).toBe(false);
      expect(result.error).toBe('File not found');
    });
  });

  // ============================================================================
  // renameItem Tests
  // ============================================================================
  describe('renameItem', () => {
    it('should rename file in same directory', async () => {
      // Arrange
      vi.mocked(fetchWithCsrf).mockResolvedValue({
        ok: true,
        json: async () => ({}),
      } as Response);

      // Act
      const result = await renameItem('/home/old.txt', 'new.txt');

      // Assert
      expect(result.ok).toBe(true);
      expect(fetchWithCsrf).toHaveBeenCalledWith('/api/fs/rename', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          oldPath: '/home/old.txt',
          newPath: '/home/new.txt',
        }),
      });
    });

    it('should rename file in root directory', async () => {
      // Arrange
      vi.mocked(fetchWithCsrf).mockResolvedValue({
        ok: true,
        json: async () => ({}),
      } as Response);

      // Act
      const result = await renameItem('/oldname.txt', 'newname.txt');

      // Assert
      expect(result.ok).toBe(true);
      expect(fetchWithCsrf).toHaveBeenCalledWith('/api/fs/rename', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          oldPath: '/oldname.txt',
          newPath: '/newname.txt',
        }),
      });
    });

    it('should handle rename error', async () => {
      // Arrange
      vi.mocked(fetchWithCsrf).mockResolvedValue({
        ok: false,
        status: 400,
        json: async () => ({ error: { message: 'Invalid name' } }),
      } as Response);

      // Act
      const result = await renameItem('/home/old.txt', 'invalid/name.txt');

      // Assert
      expect(result.ok).toBe(false);
      expect(result.error).toBe('Invalid name');
    });
  });

  // ============================================================================
  // copyItem Tests
  // ============================================================================
  describe('copyItem', () => {
    it('should copy file to destination directory', async () => {
      // Arrange
      vi.mocked(fetchWithCsrf).mockResolvedValue({
        ok: true,
        json: async () => ({}),
      } as Response);

      // Act
      const result = await copyItem('/home/source.txt', '/backup');

      // Assert
      expect(result.ok).toBe(true);
      expect(fetchWithCsrf).toHaveBeenCalledWith('/api/fs/copy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          srcPath: '/home/source.txt',
          destPath: '/backup/source.txt',
        }),
      });
    });

    it('should copy file with trailing slash in dest', async () => {
      // Arrange
      vi.mocked(fetchWithCsrf).mockResolvedValue({
        ok: true,
        json: async () => ({}),
      } as Response);

      // Act
      const result = await copyItem('/folder/file.md', '/dest/');

      // Assert
      expect(result.ok).toBe(true);
      expect(fetchWithCsrf).toHaveBeenCalledWith('/api/fs/copy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          srcPath: '/folder/file.md',
          destPath: '/dest/file.md',
        }),
      });
    });

    it('should handle copy error', async () => {
      // Arrange
      vi.mocked(fetchWithCsrf).mockResolvedValue({
        ok: false,
        status: 400,
        json: async () => ({ error: { message: 'Source not found' } }),
      } as Response);

      // Act
      const result = await copyItem('/nonexistent', '/backup');

      // Assert
      expect(result.ok).toBe(false);
      expect(result.error).toBe('Source not found');
    });
  });

  // ============================================================================
  // Clipboard Management Tests
  // ============================================================================
  describe('setClipboard + getClipboard', () => {
    it('should set and retrieve clipboard entry for copy operation', () => {
      // Arrange & Act
      setClipboard('/home/file.txt', 'file.txt', 'copy');
      const entry = expectClipboardEntry();

      // Assert
      expect(entry.path).toBe('/home/file.txt');
      expect(entry.name).toBe('file.txt');
      expect(entry.operation).toBe('copy');
    });

    it('should set and retrieve clipboard entry for cut operation', () => {
      // Arrange & Act
      setClipboard('/home/folder', 'folder', 'cut');
      const entry = expectClipboardEntry();

      // Assert
      expect(entry.path).toBe('/home/folder');
      expect(entry.name).toBe('folder');
      expect(entry.operation).toBe('cut');
    });

    it('should overwrite previous clipboard entry', () => {
      // Arrange
      setClipboard('/old/path', 'old', 'copy');

      // Act
      setClipboard('/new/path', 'new', 'cut');
      const entry = expectClipboardEntry();

      // Assert
      expect(entry.path).toBe('/new/path');
      expect(entry.name).toBe('new');
      expect(entry.operation).toBe('cut');
    });

    it('should return null when clipboard is empty', () => {
      // Arrange
      clearClipboard();

      // Act
      const entry = getClipboard();

      // Assert
      expect(entry).toBeNull();
    });

    it('should clear clipboard', () => {
      // Arrange
      setClipboard('/home/file', 'file', 'copy');

      // Act
      clearClipboard();
      const entry = getClipboard();

      // Assert
      expect(entry).toBeNull();
    });
  });

  // ============================================================================
  // pasteItem Tests
  // ============================================================================
  describe('pasteItem', () => {
    it('should paste (copy) file from clipboard', async () => {
      // Arrange
      setClipboard('/source/file.txt', 'file.txt', 'copy');
      vi.mocked(fetchWithCsrf).mockResolvedValue({
        ok: true,
        json: async () => ({}),
      } as Response);

      // Act
      const result = await pasteItem('/dest');

      // Assert
      expect(result.ok).toBe(true);
      expect(fetchWithCsrf).toHaveBeenCalledWith('/api/fs/copy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          srcPath: '/source/file.txt',
          destPath: '/dest/file.txt',
        }),
      });
      // Clipboard should still have copy entry
      expect(getClipboard()).not.toBeNull();
    });

    it('should paste (cut/move) file from clipboard', async () => {
      // Arrange
      setClipboard('/source/file.txt', 'file.txt', 'cut');
      vi.mocked(fetchWithCsrf).mockResolvedValue({
        ok: true,
        json: async () => ({}),
      } as Response);

      // Act
      const result = await pasteItem('/dest');

      // Assert
      expect(result.ok).toBe(true);
      expect(fetchWithCsrf).toHaveBeenCalledWith('/api/fs/rename', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          oldPath: '/source/file.txt',
          newPath: '/dest/file.txt',
        }),
      });
      // Clipboard should be cleared after cut
      expect(getClipboard()).toBeNull();
    });

    it('should return error when clipboard is empty', async () => {
      // Arrange
      clearClipboard();

      // Act
      const result = await pasteItem('/dest');

      // Assert
      expect(result.ok).toBe(false);
      expect(result.error).toBe('Clipboard is empty');
      expect(fetchWithCsrf).not.toHaveBeenCalled();
    });

    it('should clear clipboard only on successful cut operation', async () => {
      // Arrange
      setClipboard('/source/file.txt', 'file.txt', 'cut');
      vi.mocked(fetchWithCsrf).mockResolvedValue({
        ok: false,
        status: 400,
        json: async () => ({ error: { message: 'Destination not found' } }),
      } as Response);

      // Act
      const result = await pasteItem('/nonexistent');

      // Assert
      expect(result.ok).toBe(false);
      expect(result.error).toBe('Destination not found');
      // Clipboard should NOT be cleared on failed cut
      expect(getClipboard()).not.toBeNull();
    });

    it('should handle paste error with trailing slash in dest', async () => {
      // Arrange
      setClipboard('/source/data.csv', 'data.csv', 'copy');
      vi.mocked(fetchWithCsrf).mockResolvedValue({
        ok: false,
        status: 403,
        json: async () => ({ error: { message: 'Permission denied' } }),
      } as Response);

      // Act
      const result = await pasteItem('/dest/');

      // Assert
      expect(result.ok).toBe(false);
      expect(result.error).toBe('Permission denied');
    });
  });

  // ============================================================================
  // copyPathToClipboard Tests (navigator.clipboard)
  // ============================================================================
  describe('copyPathToClipboard', () => {
    it('should copy path to browser clipboard', async () => {
      // Arrange
      const mockWriteText = vi.fn().mockResolvedValue(undefined);
      if (!navigator.clipboard) {
        Object.defineProperty(navigator, 'clipboard', {
          value: { writeText: mockWriteText },
          writable: true,
          configurable: true,
        });
      } else {
        Object.assign(navigator.clipboard, { writeText: mockWriteText });
      }

      // Act
      copyPathToClipboard('/home/file.txt');
      await new Promise((resolve) => setTimeout(resolve, 10));

      // Assert
      expect(mockWriteText).toHaveBeenCalledWith('/home/file.txt');
    });

    it('should silently fail if writeText fails', () => {
      // Arrange
      const mockWriteText = vi.fn().mockRejectedValue(new Error('Clipboard error'));
      if (!navigator.clipboard) {
        Object.defineProperty(navigator, 'clipboard', {
          value: { writeText: mockWriteText },
          writable: true,
          configurable: true,
        });
      } else {
        Object.assign(navigator.clipboard, { writeText: mockWriteText });
      }

      // Act & Assert - should not throw
      expect(() => {
        copyPathToClipboard('/home/file.txt');
      }).not.toThrow();
    });

    it('should copy different paths', async () => {
      // Arrange
      const mockWriteText = vi.fn().mockResolvedValue(undefined);
      if (!navigator.clipboard) {
        Object.defineProperty(navigator, 'clipboard', {
          value: { writeText: mockWriteText },
          writable: true,
          configurable: true,
        });
      } else {
        Object.assign(navigator.clipboard, { writeText: mockWriteText });
      }

      // Act
      copyPathToClipboard('/path/one');
      copyPathToClipboard('/path/two');
      await new Promise((resolve) => setTimeout(resolve, 10));

      // Assert
      expect(mockWriteText).toHaveBeenNthCalledWith(1, '/path/one');
      expect(mockWriteText).toHaveBeenNthCalledWith(2, '/path/two');
    });
  });

  // ============================================================================
  // Path Utility Tests (via public functions)
  // ============================================================================
  describe('path handling in file operations', () => {
    it('should correctly join paths with trailing slash', async () => {
      // Arrange
      vi.mocked(fetchWithCsrf).mockResolvedValue({
        ok: true,
        json: async () => ({}),
      } as Response);

      // Act
      await createFile('/home/', 'test.txt');

      // Assert
      const [, requestInit] = expectFetchCall();
      const body = JSON.parse(requestInit.body as string);
      expect(body.path).toBe('/home/test.txt');
    });

    it('should correctly join paths without trailing slash', async () => {
      // Arrange
      vi.mocked(fetchWithCsrf).mockResolvedValue({
        ok: true,
        json: async () => ({}),
      } as Response);

      // Act
      await createFile('/home', 'test.txt');

      // Assert
      const [, requestInit] = expectFetchCall();
      const body = JSON.parse(requestInit.body as string);
      expect(body.path).toBe('/home/test.txt');
    });

    it('should extract dirname from nested paths', async () => {
      // Arrange
      vi.mocked(fetchWithCsrf).mockResolvedValue({
        ok: true,
        json: async () => ({}),
      } as Response);

      // Act
      await renameItem('/home/docs/file.txt', 'renamed.txt');

      // Assert
      const [, requestInit] = expectFetchCall();
      const body = JSON.parse(requestInit.body as string);
      expect(body.newPath).toBe('/home/docs/renamed.txt');
    });

    it('should handle root directory path dirname', async () => {
      // Arrange
      vi.mocked(fetchWithCsrf).mockResolvedValue({
        ok: true,
        json: async () => ({}),
      } as Response);

      // Act
      await renameItem('/file.txt', 'renamed.txt');

      // Assert
      const [, requestInit] = expectFetchCall();
      const body = JSON.parse(requestInit.body as string);
      expect(body.newPath).toBe('/renamed.txt');
    });
  });

  // ============================================================================
  // Error Handling Edge Cases
  // ============================================================================
  describe('error handling robustness', () => {
    it('should handle non-Error thrown values', async () => {
      // Arrange
      vi.mocked(fetchWithCsrf).mockRejectedValue('String error');

      // Act
      const result = await createFile('/home', 'test.txt');

      // Assert
      expect(result.ok).toBe(false);
      expect(result.error).toBe('String error');
    });

    it('should handle null error message gracefully', async () => {
      // Arrange
      vi.mocked(fetchWithCsrf).mockRejectedValue(null);

      // Act
      const result = await createFile('/home', 'test.txt');

      // Assert
      expect(result.ok).toBe(false);
      expect(result.error).toBe('null');
    });

    it('should handle missing error.message in server response', async () => {
      // Arrange
      vi.mocked(fetchWithCsrf).mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => ({ error: {} }),
      } as Response);

      // Act
      const result = await createFile('/home', 'test.txt');

      // Assert
      expect(result.ok).toBe(false);
      expect(result.error).toBe('HTTP 500');
    });
  });
});
