/**
 * FileTree menu action handler factory
 * Creates menu action handlers with proper dependencies
 */

import type { TreeNode } from './types';
import type { EventBus } from '../../../../ipc/types';
import { createMenuActionHandler as createHandler } from './useFileTreeHandlers';

export interface MenuHandlerDependencies {
  rootPath: string;
  bus?: EventBus;
  onOpenFile?: (path: string) => void;
  toggleExpand: (node: TreeNode) => Promise<void>;
  refreshNode: (parentPath: string) => Promise<void>;
  setInlineEdit: (edit: import('./types').InlineEditState | null) => void;
  setConfirmDialog: (dlg: { visible: boolean; path: string; name: string }) => void;
}

export function createMenuHandler(
  ctxNode: TreeNode | null,
  dependencies: MenuHandlerDependencies
) {
  return createHandler(ctxNode, dependencies);
}
