/**
 * FileTree event handlers
 * Extracted from FileTree.svelte for better separation of concerns
 */

import type { TreeNode } from './types';
import type { EventBus } from '../../../../ipc/types';
import {
  handleCreateFile, handleCreateFolder, handleRename,
  handleCopyPath, handleCopyRelativePath, handleSetClipboard, handlePaste,
} from '../../components/FileTreeActions';

export interface FileTreeHandlersOptions {
  rootPath: string;
  bus?: EventBus;
  onOpenFile?: (path: string) => void;
  toggleExpand: (node: TreeNode) => Promise<void>;
  refreshNode: (parentPath: string) => Promise<void>;
  setInlineEdit: (edit: import('./types').InlineEditState | null) => void;
  setConfirmDialog: (dlg: { visible: boolean; path: string; name: string }) => void;
}

export function createMenuActionHandler(
  ctxNode: TreeNode | null,
  options: FileTreeHandlersOptions
) {
  return async function handleMenuAction(action: string) {
    const {
      rootPath,
      bus,
      onOpenFile,
      toggleExpand,
      refreshNode,
      setInlineEdit,
      setConfirmDialog,
    } = options;

    const getContextDir = (): string => {
      if (!ctxNode) return rootPath;
      return ctxNode.isDir ? ctxNode.path : (ctxNode.parentPath ?? rootPath);
    };

    const contextDir = getContextDir();

    switch (action) {
      case 'open':
        if (ctxNode && !ctxNode.isDir) onOpenFile?.(ctxNode.path);
        else if (ctxNode?.isDir) await toggleExpand(ctxNode);
        break;
      case 'open-terminal':
        if (ctxNode) {
          const dir = ctxNode.isDir ? ctxNode.path : (ctxNode.parentPath ?? rootPath);
          bus?.emit('app:launch', { appId: 'terminal', args: { cwd: dir } });
        }
        break;
      case 'copy-path':
        if (ctxNode) handleCopyPath(ctxNode.path, bus);
        break;
      case 'copy-relative-path':
        if (ctxNode) handleCopyRelativePath(ctxNode.path, rootPath, bus);
        break;
      case 'rename':
        if (ctxNode) {
          setInlineEdit({
            parentPath: ctxNode.parentPath ?? rootPath,
            depth: ctxNode.depth,
            isDir: ctxNode.isDir,
            mode: 'rename',
            oldPath: ctxNode.path,
            initialValue: ctxNode.name,
          });
        }
        break;
      case 'copy':
        if (ctxNode) handleSetClipboard(ctxNode.path, 'copy');
        break;
      case 'cut':
        if (ctxNode) handleSetClipboard(ctxNode.path, 'cut');
        break;
      case 'paste':
        await handlePaste(contextDir, bus, () => refreshNode(contextDir));
        break;
      case 'delete':
        if (ctxNode) {
          setConfirmDialog({ visible: true, path: ctxNode.path, name: ctxNode.name });
        }
        break;
      case 'new-file':
        setInlineEdit({
          parentPath: contextDir,
          depth: ctxNode ? (ctxNode.isDir ? ctxNode.depth + 1 : ctxNode.depth) : 0,
          isDir: false,
          mode: 'new-file',
          initialValue: '',
        });
        if (ctxNode?.isDir && !ctxNode.expanded) await toggleExpand(ctxNode);
        break;
      case 'new-folder':
        setInlineEdit({
          parentPath: contextDir,
          depth: ctxNode ? (ctxNode.isDir ? ctxNode.depth + 1 : ctxNode.depth) : 0,
          isDir: true,
          mode: 'new-folder',
          initialValue: '',
        });
        if (ctxNode?.isDir && !ctxNode.expanded) await toggleExpand(ctxNode);
        break;
      case 'expand-collapse':
        if (ctxNode?.isDir) await toggleExpand(ctxNode);
        break;
      case 'refresh':
        await refreshNode(rootPath);
        break;
    }
  };
}

export async function commitInlineEdit(
  inlineEdit: import('./types').InlineEditState,
  options: {
    bus?: EventBus;
    refreshNode: (parentPath: string) => Promise<void>;
  }
) {
  const { bus, refreshNode } = options;
  const { parentPath, mode, oldPath, initialValue } = inlineEdit;

  if (!initialValue.trim()) return;
  const name = initialValue.trim();

  if (mode === 'rename' && oldPath) {
    await handleRename(oldPath, name, bus, () => refreshNode(parentPath));
  } else if (mode === 'new-file') {
    await handleCreateFile(parentPath, name, bus, () => refreshNode(parentPath));
  } else if (mode === 'new-folder') {
    await handleCreateFolder(parentPath, name, bus, () => refreshNode(parentPath));
  }
}
