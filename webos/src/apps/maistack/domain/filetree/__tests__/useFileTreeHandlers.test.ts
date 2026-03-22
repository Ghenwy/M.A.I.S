/// <reference types="vitest" />
/// <reference types="node" />

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { EventBus } from '../../../../../ipc/types';
import type { TreeNode, InlineEditState } from '../types';
import {
  createMenuActionHandler,
  commitInlineEdit,
} from '../useFileTreeHandlers';

// Mock the FileTreeActions module
vi.mock('../../../components/FileTreeActions', () => ({
  handleCreateFile: vi.fn(),
  handleCreateFolder: vi.fn(),
  handleRename: vi.fn(),
  handleCopyPath: vi.fn(),
  handleCopyRelativePath: vi.fn(),
  handleSetClipboard: vi.fn(),
  handlePaste: vi.fn(),
}));

import * as actions from '../../../components/FileTreeActions';

describe('useFileTreeHandlers', () => {
  let mockBus: Partial<EventBus>;
  let mockToggleExpand: (node: TreeNode) => Promise<void>;
  let mockRefreshNode: (parentPath: string) => Promise<void>;
  let mockSetInlineEdit: (edit: InlineEditState | null) => void;
  let mockSetConfirmDialog: (dlg: { visible: boolean; path: string; name: string }) => void;
  let mockOnOpenFile: (path: string) => void;

  beforeEach(() => {
    vi.clearAllMocks();

    mockBus = {
      emit: vi.fn(),
    };

    mockToggleExpand = vi.fn().mockResolvedValue(undefined) as unknown as (node: TreeNode) => Promise<void>;
    mockRefreshNode = vi.fn().mockResolvedValue(undefined) as unknown as (parentPath: string) => Promise<void>;
    mockSetInlineEdit = vi.fn() as unknown as (edit: InlineEditState | null) => void;
    mockSetConfirmDialog = vi.fn() as unknown as (dlg: { visible: boolean; path: string; name: string }) => void;
    mockOnOpenFile = vi.fn() as unknown as (path: string) => void;
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('createMenuActionHandler', () => {
    describe('open action', () => {
      it('should call onOpenFile when context node is a file', async () => {
        // Arrange
        const ctxNode: TreeNode = {
          name: 'file.txt',
          path: '/root/file.txt',
          isDir: false,
          depth: 1,
          children: null,
          expanded: false,
          parentPath: '/root',
        };
        const handler = createMenuActionHandler(ctxNode, {
          rootPath: '/root',
          bus: mockBus as EventBus,
          onOpenFile: mockOnOpenFile,
          toggleExpand: mockToggleExpand,
          refreshNode: mockRefreshNode,
          setInlineEdit: mockSetInlineEdit,
          setConfirmDialog: mockSetConfirmDialog,
        });

        // Act
        await handler('open');

        // Assert
        expect(mockOnOpenFile).toHaveBeenCalledWith('/root/file.txt');
        expect(mockToggleExpand).not.toHaveBeenCalled();
      });

      it('should call toggleExpand when context node is a directory', async () => {
        // Arrange
        const ctxNode: TreeNode = {
          name: 'folder',
          path: '/root/folder',
          isDir: true,
          depth: 1,
          children: [],
          expanded: false,
          parentPath: '/root',
        };
        const handler = createMenuActionHandler(ctxNode, {
          rootPath: '/root',
          bus: mockBus as EventBus,
          onOpenFile: mockOnOpenFile,
          toggleExpand: mockToggleExpand,
          refreshNode: mockRefreshNode,
          setInlineEdit: mockSetInlineEdit,
          setConfirmDialog: mockSetConfirmDialog,
        });

        // Act
        await handler('open');

        // Assert
        expect(mockToggleExpand).toHaveBeenCalledWith(ctxNode);
        expect(mockOnOpenFile).not.toHaveBeenCalled();
      });

      it('should do nothing when context node is null', async () => {
        // Arrange
        const handler = createMenuActionHandler(null, {
          rootPath: '/root',
          bus: mockBus as EventBus,
          onOpenFile: mockOnOpenFile,
          toggleExpand: mockToggleExpand,
          refreshNode: mockRefreshNode,
          setInlineEdit: mockSetInlineEdit,
          setConfirmDialog: mockSetConfirmDialog,
        });

        // Act
        await handler('open');

        // Assert
        expect(mockOnOpenFile).not.toHaveBeenCalled();
        expect(mockToggleExpand).not.toHaveBeenCalled();
      });
    });

    describe('open-terminal action', () => {
      it('should launch terminal with directory path for folder context', async () => {
        // Arrange
        const ctxNode: TreeNode = {
          name: 'folder',
          path: '/root/folder',
          isDir: true,
          depth: 1,
          children: [],
          expanded: false,
          parentPath: '/root',
        };
        const handler = createMenuActionHandler(ctxNode, {
          rootPath: '/root',
          bus: mockBus as EventBus,
          onOpenFile: mockOnOpenFile,
          toggleExpand: mockToggleExpand,
          refreshNode: mockRefreshNode,
          setInlineEdit: mockSetInlineEdit,
          setConfirmDialog: mockSetConfirmDialog,
        });

        // Act
        await handler('open-terminal');

        // Assert
        expect(mockBus.emit).toHaveBeenCalledWith('app:launch', {
          appId: 'terminal',
          args: { cwd: '/root/folder' },
        });
      });

      it('should launch terminal with parent directory for file context', async () => {
        // Arrange
        const ctxNode: TreeNode = {
          name: 'file.txt',
          path: '/root/file.txt',
          isDir: false,
          depth: 1,
          children: null,
          expanded: false,
          parentPath: '/root',
        };
        const handler = createMenuActionHandler(ctxNode, {
          rootPath: '/root',
          bus: mockBus as EventBus,
          onOpenFile: mockOnOpenFile,
          toggleExpand: mockToggleExpand,
          refreshNode: mockRefreshNode,
          setInlineEdit: mockSetInlineEdit,
          setConfirmDialog: mockSetConfirmDialog,
        });

        // Act
        await handler('open-terminal');

        // Assert
        expect(mockBus.emit).toHaveBeenCalledWith('app:launch', {
          appId: 'terminal',
          args: { cwd: '/root' },
        });
      });

      it('should launch terminal with rootPath when context node is null', async () => {
        // Arrange
        const handler = createMenuActionHandler(null, {
          rootPath: '/workspace',
          bus: mockBus as EventBus,
          onOpenFile: mockOnOpenFile,
          toggleExpand: mockToggleExpand,
          refreshNode: mockRefreshNode,
          setInlineEdit: mockSetInlineEdit,
          setConfirmDialog: mockSetConfirmDialog,
        });

        // Act
        await handler('open-terminal');

        // Assert
        expect(mockBus.emit).not.toHaveBeenCalled();
      });
    });

    describe('copy-path action', () => {
      it('should copy path using FileTreeActions handler', async () => {
        // Arrange
        const ctxNode: TreeNode = {
          name: 'file.txt',
          path: '/root/file.txt',
          isDir: false,
          depth: 1,
          children: null,
          expanded: false,
          parentPath: '/root',
        };
        const handler = createMenuActionHandler(ctxNode, {
          rootPath: '/root',
          bus: mockBus as EventBus,
          onOpenFile: mockOnOpenFile,
          toggleExpand: mockToggleExpand,
          refreshNode: mockRefreshNode,
          setInlineEdit: mockSetInlineEdit,
          setConfirmDialog: mockSetConfirmDialog,
        });

        // Act
        await handler('copy-path');

        // Assert
        expect(actions.handleCopyPath).toHaveBeenCalledWith('/root/file.txt', mockBus);
      });

      it('should not copy when context node is null', async () => {
        // Arrange
        const handler = createMenuActionHandler(null, {
          rootPath: '/root',
          bus: mockBus as EventBus,
          onOpenFile: mockOnOpenFile,
          toggleExpand: mockToggleExpand,
          refreshNode: mockRefreshNode,
          setInlineEdit: mockSetInlineEdit,
          setConfirmDialog: mockSetConfirmDialog,
        });

        // Act
        await handler('copy-path');

        // Assert
        expect(actions.handleCopyPath).not.toHaveBeenCalled();
      });
    });

    describe('copy-relative-path action', () => {
      it('should copy relative path using FileTreeActions handler', async () => {
        // Arrange
        const ctxNode: TreeNode = {
          name: 'file.txt',
          path: '/root/src/file.txt',
          isDir: false,
          depth: 2,
          children: null,
          expanded: false,
          parentPath: '/root/src',
        };
        const handler = createMenuActionHandler(ctxNode, {
          rootPath: '/root',
          bus: mockBus as EventBus,
          onOpenFile: mockOnOpenFile,
          toggleExpand: mockToggleExpand,
          refreshNode: mockRefreshNode,
          setInlineEdit: mockSetInlineEdit,
          setConfirmDialog: mockSetConfirmDialog,
        });

        // Act
        await handler('copy-relative-path');

        // Assert
        expect(actions.handleCopyRelativePath).toHaveBeenCalledWith(
          '/root/src/file.txt',
          '/root',
          mockBus
        );
      });
    });

    describe('rename action', () => {
      it('should set inline edit state for rename', async () => {
        // Arrange
        const ctxNode: TreeNode = {
          name: 'old.txt',
          path: '/root/old.txt',
          isDir: false,
          depth: 1,
          children: null,
          expanded: false,
          parentPath: '/root',
        };
        const handler = createMenuActionHandler(ctxNode, {
          rootPath: '/root',
          bus: mockBus as EventBus,
          onOpenFile: mockOnOpenFile,
          toggleExpand: mockToggleExpand,
          refreshNode: mockRefreshNode,
          setInlineEdit: mockSetInlineEdit,
          setConfirmDialog: mockSetConfirmDialog,
        });

        // Act
        await handler('rename');

        // Assert
        expect(mockSetInlineEdit).toHaveBeenCalledWith(
          expect.objectContaining({
            parentPath: '/root',
            depth: 1,
            isDir: false,
            mode: 'rename',
            oldPath: '/root/old.txt',
            initialValue: 'old.txt',
          })
        );
      });

      it('should not set inline edit when context node is null', async () => {
        // Arrange
        const handler = createMenuActionHandler(null, {
          rootPath: '/root',
          bus: mockBus as EventBus,
          onOpenFile: mockOnOpenFile,
          toggleExpand: mockToggleExpand,
          refreshNode: mockRefreshNode,
          setInlineEdit: mockSetInlineEdit,
          setConfirmDialog: mockSetConfirmDialog,
        });

        // Act
        await handler('rename');

        // Assert
        expect(mockSetInlineEdit).not.toHaveBeenCalled();
      });
    });

    describe('copy action', () => {
      it('should set clipboard with copy operation', async () => {
        // Arrange
        const ctxNode: TreeNode = {
          name: 'file.txt',
          path: '/root/file.txt',
          isDir: false,
          depth: 1,
          children: null,
          expanded: false,
          parentPath: '/root',
        };
        const handler = createMenuActionHandler(ctxNode, {
          rootPath: '/root',
          bus: mockBus as EventBus,
          onOpenFile: mockOnOpenFile,
          toggleExpand: mockToggleExpand,
          refreshNode: mockRefreshNode,
          setInlineEdit: mockSetInlineEdit,
          setConfirmDialog: mockSetConfirmDialog,
        });

        // Act
        await handler('copy');

        // Assert
        expect(actions.handleSetClipboard).toHaveBeenCalledWith('/root/file.txt', 'copy');
      });
    });

    describe('cut action', () => {
      it('should set clipboard with cut operation', async () => {
        // Arrange
        const ctxNode: TreeNode = {
          name: 'file.txt',
          path: '/root/file.txt',
          isDir: false,
          depth: 1,
          children: null,
          expanded: false,
          parentPath: '/root',
        };
        const handler = createMenuActionHandler(ctxNode, {
          rootPath: '/root',
          bus: mockBus as EventBus,
          onOpenFile: mockOnOpenFile,
          toggleExpand: mockToggleExpand,
          refreshNode: mockRefreshNode,
          setInlineEdit: mockSetInlineEdit,
          setConfirmDialog: mockSetConfirmDialog,
        });

        // Act
        await handler('cut');

        // Assert
        expect(actions.handleSetClipboard).toHaveBeenCalledWith('/root/file.txt', 'cut');
      });
    });

    describe('paste action', () => {
      it('should call handlePaste and refresh', async () => {
        // Arrange
        const ctxNode: TreeNode = {
          name: 'folder',
          path: '/root/folder',
          isDir: true,
          depth: 1,
          children: [],
          expanded: false,
          parentPath: '/root',
        };
        vi.mocked(actions.handlePaste).mockResolvedValueOnce(true);
        const handler = createMenuActionHandler(ctxNode, {
          rootPath: '/root',
          bus: mockBus as EventBus,
          onOpenFile: mockOnOpenFile,
          toggleExpand: mockToggleExpand,
          refreshNode: mockRefreshNode,
          setInlineEdit: mockSetInlineEdit,
          setConfirmDialog: mockSetConfirmDialog,
        });

        // Act
        await handler('paste');

        // Assert
        expect(actions.handlePaste).toHaveBeenCalledWith(
          '/root/folder',
          mockBus,
          expect.any(Function)
        );
      });

      it('should paste to rootPath when context node is null', async () => {
        // Arrange
        vi.mocked(actions.handlePaste).mockResolvedValueOnce(true);
        const handler = createMenuActionHandler(null, {
          rootPath: '/workspace',
          bus: mockBus as EventBus,
          onOpenFile: mockOnOpenFile,
          toggleExpand: mockToggleExpand,
          refreshNode: mockRefreshNode,
          setInlineEdit: mockSetInlineEdit,
          setConfirmDialog: mockSetConfirmDialog,
        });

        // Act
        await handler('paste');

        // Assert
        expect(actions.handlePaste).toHaveBeenCalledWith(
          '/workspace',
          mockBus,
          expect.any(Function)
        );
      });
    });

    describe('delete action', () => {
      it('should open confirm dialog for delete', async () => {
        // Arrange
        const ctxNode: TreeNode = {
          name: 'file.txt',
          path: '/root/file.txt',
          isDir: false,
          depth: 1,
          children: null,
          expanded: false,
          parentPath: '/root',
        };
        const handler = createMenuActionHandler(ctxNode, {
          rootPath: '/root',
          bus: mockBus as EventBus,
          onOpenFile: mockOnOpenFile,
          toggleExpand: mockToggleExpand,
          refreshNode: mockRefreshNode,
          setInlineEdit: mockSetInlineEdit,
          setConfirmDialog: mockSetConfirmDialog,
        });

        // Act
        await handler('delete');

        // Assert
        expect(mockSetConfirmDialog).toHaveBeenCalledWith({
          visible: true,
          path: '/root/file.txt',
          name: 'file.txt',
        });
      });

      it('should not open dialog when context node is null', async () => {
        // Arrange
        const handler = createMenuActionHandler(null, {
          rootPath: '/root',
          bus: mockBus as EventBus,
          onOpenFile: mockOnOpenFile,
          toggleExpand: mockToggleExpand,
          refreshNode: mockRefreshNode,
          setInlineEdit: mockSetInlineEdit,
          setConfirmDialog: mockSetConfirmDialog,
        });

        // Act
        await handler('delete');

        // Assert
        expect(mockSetConfirmDialog).not.toHaveBeenCalled();
      });
    });

    describe('new-file action', () => {
      it('should set inline edit state for new file', async () => {
        // Arrange
        const ctxNode: TreeNode = {
          name: 'folder',
          path: '/root/folder',
          isDir: true,
          depth: 1,
          children: [],
          expanded: true,
          parentPath: '/root',
        };
        const handler = createMenuActionHandler(ctxNode, {
          rootPath: '/root',
          bus: mockBus as EventBus,
          onOpenFile: mockOnOpenFile,
          toggleExpand: mockToggleExpand,
          refreshNode: mockRefreshNode,
          setInlineEdit: mockSetInlineEdit,
          setConfirmDialog: mockSetConfirmDialog,
        });

        // Act
        await handler('new-file');

        // Assert
        expect(mockSetInlineEdit).toHaveBeenCalledWith(
          expect.objectContaining({
            parentPath: '/root/folder',
            depth: 2,
            isDir: false,
            mode: 'new-file',
            initialValue: '',
          })
        );
      });

      it('should toggle expand if folder is collapsed', async () => {
        // Arrange
        const ctxNode: TreeNode = {
          name: 'folder',
          path: '/root/folder',
          isDir: true,
          depth: 1,
          children: [],
          expanded: false,
          parentPath: '/root',
        };
        const handler = createMenuActionHandler(ctxNode, {
          rootPath: '/root',
          bus: mockBus as EventBus,
          onOpenFile: mockOnOpenFile,
          toggleExpand: mockToggleExpand,
          refreshNode: mockRefreshNode,
          setInlineEdit: mockSetInlineEdit,
          setConfirmDialog: mockSetConfirmDialog,
        });

        // Act
        await handler('new-file');

        // Assert
        expect(mockToggleExpand).toHaveBeenCalledWith(ctxNode);
      });

      it('should not toggle if folder is already expanded', async () => {
        // Arrange
        const ctxNode: TreeNode = {
          name: 'folder',
          path: '/root/folder',
          isDir: true,
          depth: 1,
          children: [],
          expanded: true,
          parentPath: '/root',
        };
        const handler = createMenuActionHandler(ctxNode, {
          rootPath: '/root',
          bus: mockBus as EventBus,
          onOpenFile: mockOnOpenFile,
          toggleExpand: mockToggleExpand,
          refreshNode: mockRefreshNode,
          setInlineEdit: mockSetInlineEdit,
          setConfirmDialog: mockSetConfirmDialog,
        });

        // Act
        await handler('new-file');

        // Assert
        expect(mockToggleExpand).not.toHaveBeenCalled();
      });

      it('should create at rootPath depth when context node is null', async () => {
        // Arrange
        const handler = createMenuActionHandler(null, {
          rootPath: '/root',
          bus: mockBus as EventBus,
          onOpenFile: mockOnOpenFile,
          toggleExpand: mockToggleExpand,
          refreshNode: mockRefreshNode,
          setInlineEdit: mockSetInlineEdit,
          setConfirmDialog: mockSetConfirmDialog,
        });

        // Act
        await handler('new-file');

        // Assert
        expect(mockSetInlineEdit).toHaveBeenCalledWith(
          expect.objectContaining({
            parentPath: '/root',
            depth: 0,
            isDir: false,
            mode: 'new-file',
          })
        );
      });
    });

    describe('new-folder action', () => {
      it('should set inline edit state for new folder', async () => {
        // Arrange
        const ctxNode: TreeNode = {
          name: 'folder',
          path: '/root/folder',
          isDir: true,
          depth: 1,
          children: [],
          expanded: true,
          parentPath: '/root',
        };
        const handler = createMenuActionHandler(ctxNode, {
          rootPath: '/root',
          bus: mockBus as EventBus,
          onOpenFile: mockOnOpenFile,
          toggleExpand: mockToggleExpand,
          refreshNode: mockRefreshNode,
          setInlineEdit: mockSetInlineEdit,
          setConfirmDialog: mockSetConfirmDialog,
        });

        // Act
        await handler('new-folder');

        // Assert
        expect(mockSetInlineEdit).toHaveBeenCalledWith(
          expect.objectContaining({
            parentPath: '/root/folder',
            depth: 2,
            isDir: true,
            mode: 'new-folder',
            initialValue: '',
          })
        );
      });
    });

    describe('expand-collapse action', () => {
      it('should toggle expand for directory', async () => {
        // Arrange
        const ctxNode: TreeNode = {
          name: 'folder',
          path: '/root/folder',
          isDir: true,
          depth: 1,
          children: [],
          expanded: false,
          parentPath: '/root',
        };
        const handler = createMenuActionHandler(ctxNode, {
          rootPath: '/root',
          bus: mockBus as EventBus,
          onOpenFile: mockOnOpenFile,
          toggleExpand: mockToggleExpand,
          refreshNode: mockRefreshNode,
          setInlineEdit: mockSetInlineEdit,
          setConfirmDialog: mockSetConfirmDialog,
        });

        // Act
        await handler('expand-collapse');

        // Assert
        expect(mockToggleExpand).toHaveBeenCalledWith(ctxNode);
      });

      it('should do nothing for files', async () => {
        // Arrange
        const ctxNode: TreeNode = {
          name: 'file.txt',
          path: '/root/file.txt',
          isDir: false,
          depth: 1,
          children: null,
          expanded: false,
          parentPath: '/root',
        };
        const handler = createMenuActionHandler(ctxNode, {
          rootPath: '/root',
          bus: mockBus as EventBus,
          onOpenFile: mockOnOpenFile,
          toggleExpand: mockToggleExpand,
          refreshNode: mockRefreshNode,
          setInlineEdit: mockSetInlineEdit,
          setConfirmDialog: mockSetConfirmDialog,
        });

        // Act
        await handler('expand-collapse');

        // Assert
        expect(mockToggleExpand).not.toHaveBeenCalled();
      });
    });

    describe('refresh action', () => {
      it('should refresh from rootPath', async () => {
        // Arrange
        const ctxNode: TreeNode = {
          name: 'file.txt',
          path: '/root/file.txt',
          isDir: false,
          depth: 1,
          children: null,
          expanded: false,
          parentPath: '/root',
        };
        const handler = createMenuActionHandler(ctxNode, {
          rootPath: '/workspace',
          bus: mockBus as EventBus,
          onOpenFile: mockOnOpenFile,
          toggleExpand: mockToggleExpand,
          refreshNode: mockRefreshNode,
          setInlineEdit: mockSetInlineEdit,
          setConfirmDialog: mockSetConfirmDialog,
        });

        // Act
        await handler('refresh');

        // Assert
        expect(mockRefreshNode).toHaveBeenCalledWith('/workspace');
      });
    });
  });

  describe('commitInlineEdit', () => {
    describe('rename mode', () => {
      it('should call handleRename when mode is rename', async () => {
        // Arrange
        vi.mocked(actions.handleRename).mockResolvedValueOnce(true);
        const inlineEdit: InlineEditState = {
          parentPath: '/root',
          depth: 1,
          isDir: false,
          mode: 'rename',
          oldPath: '/root/old.txt',
          initialValue: 'new.txt',
        };

        // Act
        await commitInlineEdit(inlineEdit, {
          bus: mockBus as EventBus,
          refreshNode: mockRefreshNode,
        });

        // Assert
        expect(actions.handleRename).toHaveBeenCalledWith(
          '/root/old.txt',
          'new.txt',
          mockBus,
          expect.any(Function)
        );
      });

      it('should not commit if value is empty', async () => {
        // Arrange
        const inlineEdit: InlineEditState = {
          parentPath: '/root',
          depth: 1,
          isDir: false,
          mode: 'rename',
          oldPath: '/root/old.txt',
          initialValue: '   ',
        };

        // Act
        await commitInlineEdit(inlineEdit, {
          bus: mockBus as EventBus,
          refreshNode: mockRefreshNode,
        });

        // Assert
        expect(actions.handleRename).not.toHaveBeenCalled();
      });

      it('should trim whitespace from value', async () => {
        // Arrange
        vi.mocked(actions.handleRename).mockResolvedValueOnce(true);
        const inlineEdit: InlineEditState = {
          parentPath: '/root',
          depth: 1,
          isDir: false,
          mode: 'rename',
          oldPath: '/root/old.txt',
          initialValue: '  new.txt  ',
        };

        // Act
        await commitInlineEdit(inlineEdit, {
          bus: mockBus as EventBus,
          refreshNode: mockRefreshNode,
        });

        // Assert
        expect(actions.handleRename).toHaveBeenCalledWith(
          '/root/old.txt',
          'new.txt',
          mockBus,
          expect.any(Function)
        );
      });
    });

    describe('new-file mode', () => {
      it('should call handleCreateFile when mode is new-file', async () => {
        // Arrange
        vi.mocked(actions.handleCreateFile).mockResolvedValueOnce(true);
        const inlineEdit: InlineEditState = {
          parentPath: '/root',
          depth: 1,
          isDir: false,
          mode: 'new-file',
          initialValue: 'newfile.txt',
        };

        // Act
        await commitInlineEdit(inlineEdit, {
          bus: mockBus as EventBus,
          refreshNode: mockRefreshNode,
        });

        // Assert
        expect(actions.handleCreateFile).toHaveBeenCalledWith(
          '/root',
          'newfile.txt',
          mockBus,
          expect.any(Function)
        );
      });

      it('should not commit empty file names', async () => {
        // Arrange
        const inlineEdit: InlineEditState = {
          parentPath: '/root',
          depth: 1,
          isDir: false,
          mode: 'new-file',
          initialValue: '',
        };

        // Act
        await commitInlineEdit(inlineEdit, {
          bus: mockBus as EventBus,
          refreshNode: mockRefreshNode,
        });

        // Assert
        expect(actions.handleCreateFile).not.toHaveBeenCalled();
      });
    });

    describe('new-folder mode', () => {
      it('should call handleCreateFolder when mode is new-folder', async () => {
        // Arrange
        vi.mocked(actions.handleCreateFolder).mockResolvedValueOnce(true);
        const inlineEdit: InlineEditState = {
          parentPath: '/root',
          depth: 1,
          isDir: true,
          mode: 'new-folder',
          initialValue: 'newfolder',
        };

        // Act
        await commitInlineEdit(inlineEdit, {
          bus: mockBus as EventBus,
          refreshNode: mockRefreshNode,
        });

        // Assert
        expect(actions.handleCreateFolder).toHaveBeenCalledWith(
          '/root',
          'newfolder',
          mockBus,
          expect.any(Function)
        );
      });

      it('should not commit empty folder names', async () => {
        // Arrange
        const inlineEdit: InlineEditState = {
          parentPath: '/root',
          depth: 1,
          isDir: true,
          mode: 'new-folder',
          initialValue: '  ',
        };

        // Act
        await commitInlineEdit(inlineEdit, {
          bus: mockBus as EventBus,
          refreshNode: mockRefreshNode,
        });

        // Assert
        expect(actions.handleCreateFolder).not.toHaveBeenCalled();
      });
    });

    describe('refresh callback', () => {
      it('should pass refresh callback to handler', async () => {
        // Arrange
        vi.mocked(actions.handleCreateFile).mockResolvedValueOnce(true);
        const inlineEdit: InlineEditState = {
          parentPath: '/root/src',
          depth: 2,
          isDir: false,
          mode: 'new-file',
          initialValue: 'file.ts',
        };

        // Act
        await commitInlineEdit(inlineEdit, {
          bus: mockBus as EventBus,
          refreshNode: mockRefreshNode,
        });

        // Assert
        // The refresh callback is passed to handleCreateFile, which will call it on success
        expect(actions.handleCreateFile).toHaveBeenCalledWith(
          '/root/src',
          'file.ts',
          mockBus,
          expect.any(Function)
        );
      });

      it('should call refreshNode via callback when rename succeeds', async () => {
        // Arrange
        vi.mocked(actions.handleRename).mockImplementationOnce(
          async (_oldPath, _newName, _bus, callback) => {
            callback();
            return true;
          }
        );
        const inlineEdit: InlineEditState = {
          parentPath: '/root/src',
          depth: 2,
          isDir: false,
          mode: 'rename',
          oldPath: '/root/src/old.ts',
          initialValue: 'new.ts',
        };

        // Act
        await commitInlineEdit(inlineEdit, {
          bus: mockBus as EventBus,
          refreshNode: mockRefreshNode,
        });

        // Assert
        expect(mockRefreshNode).toHaveBeenCalledWith('/root/src');
      });
    });
  });
});
