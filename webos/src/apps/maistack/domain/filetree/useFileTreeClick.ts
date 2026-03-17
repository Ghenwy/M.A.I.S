/**
 * FileTree click handlers
 * Single-click to select and open files
 * Direct interaction without timer delays
 */

import type { TreeNode } from './types';

export type ClickHandler = (node: TreeNode) => void;

export function createClickHandlers(
  setSelectedPath: (path: string) => void,
  toggleExpand: (node: TreeNode) => void,
  onOpenFile?: (path: string) => void
) {
  // Single-click: select + act immediately
  const handleClick: ClickHandler = (node) => {
    setSelectedPath(node.path);
    if (node.isDir) {
      toggleExpand(node);
    } else {
      // Files open immediately on single click
      onOpenFile?.(node.path);
    }
  };

  // Double-click kept for backward compatibility but behaves same as single-click
  const handleDoubleClick: ClickHandler = (node) => {
    setSelectedPath(node.path);
    if (node.isDir) {
      toggleExpand(node);
    } else {
      onOpenFile?.(node.path);
    }
  };

  return { handleClick, handleDoubleClick };
}
