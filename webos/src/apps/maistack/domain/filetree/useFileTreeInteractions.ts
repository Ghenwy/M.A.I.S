/**
 * FileTree user interaction handlers
 * Separated from data and UI concerns
 */

import type { TreeNode } from './types';
import { findNode } from './TreeFilter';

export interface ContextMenuState {
  visible: boolean;
  x: number;
  y: number;
  node: TreeNode | null;
}

export type ContextMenuTarget = 'file' | 'folder' | 'empty';

export function handleContextMenu(
  e: MouseEvent,
  allNodes: TreeNode[],
  setSelectedPath: (path: string) => void
): ContextMenuState {
  e.preventDefault();
  const x = e.clientX;
  const y = e.clientY;

  const target = (e.target as HTMLElement).closest('[data-node-path]') as HTMLElement | null;
  if (target) {
    const nodePath = target.dataset.nodePath;
    if (!nodePath) {
      return { visible: true, x, y, node: null };
    }
    const node = findNode(allNodes, nodePath);
    if (node) {
      setSelectedPath(node.path);
      return { visible: true, x, y, node };
    }
  }
  // Right-click on empty space
  return { visible: true, x, y, node: null };
}

export function getContextMenuTargetType(ctxMenu: ContextMenuState): ContextMenuTarget {
  if (!ctxMenu.node) return 'empty';
  return ctxMenu.node.isDir ? 'folder' : 'file';
}
