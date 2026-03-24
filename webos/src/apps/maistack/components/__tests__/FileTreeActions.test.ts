/// <reference types="vitest" />
/// <reference types="node" />

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { EventBus } from '../../../../ipc/types';
import {
  handleCreateFile,
  handleCreateFolder,
  handleDelete,
  handleRename,
  handleCopy,
  handlePaste,
  handleCopyPath,
  handleCopyRelativePath,
  handleSetClipboard,
  getClipboard,
} from '../FileTreeActions';

// Mock file-operations module
vi.mock('../../services/file-operations', () => ({
  createFile: vi.fn(),
  createFolder: vi.fn(),
  deleteItem: vi.fn(),
  renameItem: vi.fn(),
  copyItem: vi.fn(),
  pasteItem: vi.fn(),
  copyPathToClipboard: vi.fn(),
  setClipboard: vi.fn(),
  getClipboard: vi.fn(),
}));

import * as fileOps from '../../services/file-operations';

describe('FileTreeActions', () => {
  let mockBus: Partial<EventBus>;
  let mockRefresh: () => void;

  beforeEach(() => {
    vi.clearAllMocks();

    mockBus = {
      emit: vi.fn(),
    };

    mockRefresh = vi.fn() as unknown as () => void;
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('handleCreateFile', () => {
    it('should create file and emit success notification on success', async () => {
      // Arrange
      vi.mocked(fileOps.createFile).mockResolvedValueOnce({ ok: true });
      const dirPath = '/root';
      const name = 'test.txt';

      // Act
      const result = await handleCreateFile(dirPath, name, mockBus as EventBus, mockRefresh);

      // Assert
      expect(result).toBe(true);
      expect(fileOps.createFile).toHaveBeenCalledWith(dirPath, name);
      expect(mockRefresh).toHaveBeenCalledOnce();
      expect(mockBus.emit).toHaveBeenCalledWith(
        'notification:show',
        expect.objectContaining({
          title: 'File created',
          message: name,
          type: 'success',
        })
      );
    });

    it('should return false and emit error notification on failure', async () => {
      // Arrange
      const errorMessage = 'Permission denied';
      vi.mocked(fileOps.createFile).mockResolvedValueOnce({ ok: false, error: errorMessage });
      const dirPath = '/root';
      const name = 'test.txt';

      // Act
      const result = await handleCreateFile(dirPath, name, mockBus as EventBus, mockRefresh);

      // Assert
      expect(result).toBe(false);
      expect(mockRefresh).not.toHaveBeenCalled();
      expect(mockBus.emit).toHaveBeenCalledWith(
        'notification:show',
        expect.objectContaining({
          title: 'Create failed',
          message: errorMessage,
          type: 'error',
        })
      );
    });

    it('should handle missing error message gracefully', async () => {
      // Arrange
      vi.mocked(fileOps.createFile).mockResolvedValueOnce({ ok: false });
      const dirPath = '/root';
      const name = 'test.txt';

      // Act
      const result = await handleCreateFile(dirPath, name, mockBus as EventBus, mockRefresh);

      // Assert
      expect(result).toBe(false);
      expect(mockBus.emit).toHaveBeenCalledWith(
        'notification:show',
        expect.objectContaining({
          message: 'Unknown error',
        })
      );
    });

    it('should handle undefined bus gracefully', async () => {
      // Arrange
      vi.mocked(fileOps.createFile).mockResolvedValueOnce({ ok: true });
      const dirPath = '/root';
      const name = 'test.txt';

      // Act
      const result = await handleCreateFile(dirPath, name, undefined, mockRefresh);

      // Assert
      expect(result).toBe(true);
      expect(mockRefresh).toHaveBeenCalledOnce();
    });
  });

  describe('handleCreateFolder', () => {
    it('should create folder and emit success notification', async () => {
      // Arrange
      vi.mocked(fileOps.createFolder).mockResolvedValueOnce({ ok: true });
      const dirPath = '/root';
      const name = 'newFolder';

      // Act
      const result = await handleCreateFolder(dirPath, name, mockBus as EventBus, mockRefresh);

      // Assert
      expect(result).toBe(true);
      expect(fileOps.createFolder).toHaveBeenCalledWith(dirPath, name);
      expect(mockRefresh).toHaveBeenCalledOnce();
      expect(mockBus.emit).toHaveBeenCalledWith(
        'notification:show',
        expect.objectContaining({
          title: 'Folder created',
          message: name,
          type: 'success',
        })
      );
    });

    it('should return false on failure', async () => {
      // Arrange
      const errorMessage = 'Folder already exists';
      vi.mocked(fileOps.createFolder).mockResolvedValueOnce({ ok: false, error: errorMessage });
      const dirPath = '/root';
      const name = 'newFolder';

      // Act
      const result = await handleCreateFolder(dirPath, name, mockBus as EventBus, mockRefresh);

      // Assert
      expect(result).toBe(false);
      expect(mockRefresh).not.toHaveBeenCalled();
    });
  });

  describe('handleDelete', () => {
    it('should delete item and emit success notification', async () => {
      // Arrange
      vi.mocked(fileOps.deleteItem).mockResolvedValueOnce({ ok: true });
      const path = '/root/test.txt';

      // Act
      const result = await handleDelete(path, mockBus as EventBus, mockRefresh);

      // Assert
      expect(result).toBe(true);
      expect(fileOps.deleteItem).toHaveBeenCalledWith(path);
      expect(mockRefresh).toHaveBeenCalledOnce();
      expect(mockBus.emit).toHaveBeenCalledWith(
        'notification:show',
        expect.objectContaining({
          title: 'Deleted',
          message: 'test.txt',
          type: 'success',
        })
      );
    });

    it('should extract filename from path for notification', async () => {
      // Arrange
      vi.mocked(fileOps.deleteItem).mockResolvedValueOnce({ ok: true });
      const path = '/root/deeply/nested/file.txt';

      // Act
      await handleDelete(path, mockBus as EventBus, mockRefresh);

      // Assert
      expect(mockBus.emit).toHaveBeenCalledWith(
        'notification:show',
        expect.objectContaining({
          message: 'file.txt',
        })
      );
    });

    it('should use full path if no basename found', async () => {
      // Arrange
      vi.mocked(fileOps.deleteItem).mockResolvedValueOnce({ ok: true });
      const path = 'root';

      // Act
      await handleDelete(path, mockBus as EventBus, mockRefresh);

      // Assert
      expect(mockBus.emit).toHaveBeenCalledWith(
        'notification:show',
        expect.objectContaining({
          message: path,
        })
      );
    });

    it('should return false on failure', async () => {
      // Arrange
      vi.mocked(fileOps.deleteItem).mockResolvedValueOnce({ ok: false, error: 'Access denied' });
      const path = '/root/test.txt';

      // Act
      const result = await handleDelete(path, mockBus as EventBus, mockRefresh);

      // Assert
      expect(result).toBe(false);
      expect(mockRefresh).not.toHaveBeenCalled();
    });
  });

  describe('handleRename', () => {
    it('should rename item and emit success notification', async () => {
      // Arrange
      vi.mocked(fileOps.renameItem).mockResolvedValueOnce({ ok: true });
      const oldPath = '/root/old.txt';
      const newName = 'new.txt';

      // Act
      const result = await handleRename(oldPath, newName, mockBus as EventBus, mockRefresh);

      // Assert
      expect(result).toBe(true);
      expect(fileOps.renameItem).toHaveBeenCalledWith(oldPath, newName);
      expect(mockRefresh).toHaveBeenCalledOnce();
      expect(mockBus.emit).toHaveBeenCalledWith(
        'notification:show',
        expect.objectContaining({
          title: 'Renamed',
          message: newName,
          type: 'success',
        })
      );
    });

    it('should return false on failure', async () => {
      // Arrange
      vi.mocked(fileOps.renameItem).mockResolvedValueOnce({ ok: false, error: 'File exists' });
      const oldPath = '/root/old.txt';
      const newName = 'new.txt';

      // Act
      const result = await handleRename(oldPath, newName, mockBus as EventBus, mockRefresh);

      // Assert
      expect(result).toBe(false);
      expect(mockRefresh).not.toHaveBeenCalled();
    });
  });

  describe('handleCopy', () => {
    it('should copy item and emit success notification', async () => {
      // Arrange
      vi.mocked(fileOps.copyItem).mockResolvedValueOnce({ ok: true });
      const srcPath = '/root/file.txt';
      const destDir = '/root/backup';

      // Act
      const result = await handleCopy(srcPath, destDir, mockBus as EventBus, mockRefresh);

      // Assert
      expect(result).toBe(true);
      expect(fileOps.copyItem).toHaveBeenCalledWith(srcPath, destDir);
      expect(mockRefresh).toHaveBeenCalledOnce();
      expect(mockBus.emit).toHaveBeenCalledWith(
        'notification:show',
        expect.objectContaining({
          title: 'Copied',
          message: 'file.txt',
          type: 'success',
        })
      );
    });

    it('should return false on failure', async () => {
      // Arrange
      vi.mocked(fileOps.copyItem).mockResolvedValueOnce({ ok: false, error: 'Not found' });
      const srcPath = '/root/file.txt';
      const destDir = '/root/backup';

      // Act
      const result = await handleCopy(srcPath, destDir, mockBus as EventBus, mockRefresh);

      // Assert
      expect(result).toBe(false);
      expect(mockRefresh).not.toHaveBeenCalled();
    });
  });

  describe('handlePaste', () => {
    it('should paste item and emit success notification', async () => {
      // Arrange
      vi.mocked(fileOps.pasteItem).mockResolvedValueOnce({ ok: true });
      const destDir = '/root/backup';

      // Act
      const result = await handlePaste(destDir, mockBus as EventBus, mockRefresh);

      // Assert
      expect(result).toBe(true);
      expect(fileOps.pasteItem).toHaveBeenCalledWith(destDir);
      expect(mockRefresh).toHaveBeenCalledOnce();
      expect(mockBus.emit).toHaveBeenCalledWith(
        'notification:show',
        expect.objectContaining({
          title: 'Pasted',
          type: 'success',
        })
      );
    });

    it('should return false when paste fails', async () => {
      // Arrange
      vi.mocked(fileOps.pasteItem).mockResolvedValueOnce({ ok: false, error: 'Clipboard empty' });
      const destDir = '/root/backup';

      // Act
      const result = await handlePaste(destDir, mockBus as EventBus, mockRefresh);

      // Assert
      expect(result).toBe(false);
      expect(mockRefresh).not.toHaveBeenCalled();
    });
  });

  describe('handleCopyPath', () => {
    it('should copy path to clipboard and emit notification', () => {
      // Arrange
      vi.mocked(fileOps.copyPathToClipboard).mockImplementationOnce(() => {});
      const path = '/root/test.txt';

      // Act
      handleCopyPath(path, mockBus as EventBus);

      // Assert
      expect(fileOps.copyPathToClipboard).toHaveBeenCalledWith(path);
      expect(mockBus.emit).toHaveBeenCalledWith(
        'notification:show',
        expect.objectContaining({
          title: 'Copied path',
          message: path,
          type: 'info',
        })
      );
    });

    it('should handle undefined bus gracefully', () => {
      // Arrange
      vi.mocked(fileOps.copyPathToClipboard).mockImplementationOnce(() => {});
      const path = '/root/test.txt';

      // Act
      handleCopyPath(path, undefined);

      // Assert
      expect(fileOps.copyPathToClipboard).toHaveBeenCalledWith(path);
    });
  });

  describe('handleCopyRelativePath', () => {
    it('should compute and copy relative path', () => {
      // Arrange
      vi.mocked(fileOps.copyPathToClipboard).mockImplementationOnce(() => {});
      const path = '/root/src/components/Button.ts';
      const rootPath = '/root';

      // Act
      handleCopyRelativePath(path, rootPath, mockBus as EventBus);

      // Assert
      expect(fileOps.copyPathToClipboard).toHaveBeenCalledWith('src/components/Button.ts');
      expect(mockBus.emit).toHaveBeenCalledWith(
        'notification:show',
        expect.objectContaining({
          title: 'Copied relative path',
          message: 'src/components/Button.ts',
        })
      );
    });

    it('should return full path if not under root', () => {
      // Arrange
      vi.mocked(fileOps.copyPathToClipboard).mockImplementationOnce(() => {});
      const path = '/other/file.txt';
      const rootPath = '/root';

      // Act
      handleCopyRelativePath(path, rootPath, mockBus as EventBus);

      // Assert
      expect(fileOps.copyPathToClipboard).toHaveBeenCalledWith('/other/file.txt');
    });

    it('should strip leading slash from relative path', () => {
      // Arrange
      vi.mocked(fileOps.copyPathToClipboard).mockImplementationOnce(() => {});
      const path = '/root/file.txt';
      const rootPath = '/root';

      // Act
      handleCopyRelativePath(path, rootPath, mockBus as EventBus);

      // Assert
      expect(fileOps.copyPathToClipboard).toHaveBeenCalledWith('file.txt');
    });
  });

  describe('handleSetClipboard', () => {
    it('should set clipboard with copy operation', () => {
      // Arrange
      vi.mocked(fileOps.setClipboard).mockImplementationOnce(() => {});
      const path = '/root/file.txt';

      // Act
      handleSetClipboard(path, 'copy');

      // Assert
      expect(fileOps.setClipboard).toHaveBeenCalledWith(path, 'file.txt', 'copy');
    });

    it('should set clipboard with cut operation', () => {
      // Arrange
      vi.mocked(fileOps.setClipboard).mockImplementationOnce(() => {});
      const path = '/root/file.txt';

      // Act
      handleSetClipboard(path, 'cut');

      // Assert
      expect(fileOps.setClipboard).toHaveBeenCalledWith(path, 'file.txt', 'cut');
    });

    it('should extract basename for deeply nested paths', () => {
      // Arrange
      vi.mocked(fileOps.setClipboard).mockImplementationOnce(() => {});
      const path = '/root/deeply/nested/path/file.txt';

      // Act
      handleSetClipboard(path, 'copy');

      // Assert
      expect(fileOps.setClipboard).toHaveBeenCalledWith(path, 'file.txt', 'copy');
    });

    it('should use full path if no basename found', () => {
      // Arrange
      vi.mocked(fileOps.setClipboard).mockImplementationOnce(() => {});
      const path = 'root';

      // Act
      handleSetClipboard(path, 'copy');

      // Assert
      expect(fileOps.setClipboard).toHaveBeenCalledWith(path, 'root', 'copy');
    });
  });

  describe('getClipboard (re-export)', () => {
    it('should return clipboard contents', () => {
      // Arrange
      const mockClipboard = { path: '/root/file.txt', name: 'file.txt', operation: 'copy' as const };
      vi.mocked(fileOps.getClipboard).mockReturnValueOnce(mockClipboard);

      // Act
      const result = getClipboard();

      // Assert
      expect(result).toEqual(mockClipboard);
      expect(fileOps.getClipboard).toHaveBeenCalledOnce();
    });

    it('should return null when clipboard is empty', () => {
      // Arrange
      vi.mocked(fileOps.getClipboard).mockReturnValueOnce(null);

      // Act
      const result = getClipboard();

      // Assert
      expect(result).toBeNull();
    });
  });

  describe('notification randomId generation', () => {
    it('should emit notifications with unique ids', async () => {
      // Arrange
      vi.mocked(fileOps.createFile).mockResolvedValue({ ok: true });
      const dirPath = '/root';

      // Act
      await handleCreateFile(dirPath, 'file1.txt', mockBus as EventBus, vi.fn());
      await handleCreateFile(dirPath, 'file2.txt', mockBus as EventBus, vi.fn());

      // Assert
      expect(mockBus.emit).toHaveBeenCalledTimes(2);
      const emitMock = vi.mocked(mockBus.emit as NonNullable<typeof mockBus.emit>);
      const calls = emitMock.mock.calls;
      const id1 = (calls[0]?.[1] as unknown as Record<string, unknown>)?.id;
      const id2 = (calls[1]?.[1] as unknown as Record<string, unknown>)?.id;
      expect(id1).not.toBe(id2);
      expect(typeof id1).toBe('string');
      expect(typeof id2).toBe('string');
    });
  });

  describe('notification duration', () => {
    it('should set notification duration to 3000ms', async () => {
      // Arrange
      vi.mocked(fileOps.createFile).mockResolvedValueOnce({ ok: true });
      const dirPath = '/root';

      // Act
      await handleCreateFile(dirPath, 'file.txt', mockBus as EventBus, vi.fn());

      // Assert
      expect(mockBus.emit).toHaveBeenCalledWith(
        'notification:show',
        expect.objectContaining({
          duration: 3000,
        })
      );
    });
  });
});
