/**
 * TreeFilter: Pure functions for filtering and sorting tree nodes
 * Domain logic - NO Svelte imports, NO side effects
 */

import type { TreeNode } from './types';

/**
 * Build flat list of visible nodes from hierarchical tree
 * @param nodes - Root level nodes
 * @returns Flat array where expanded directories have their children interleaved
 */
export function buildVisibleNodes(nodes: TreeNode[]): TreeNode[] {
  const result: TreeNode[] = [];
  for (const node of nodes) {
    result.push(node);
    if (node.isDir && node.expanded && node.children) {
      result.push(...buildVisibleNodes(node.children));
    }
  }
  return result;
}

/**
 * Find a node by path in the tree
 * @param nodes - Root level nodes
 * @param path - Path to search for
 * @returns Found node or null
 */
export function findNode(nodes: TreeNode[], path: string): TreeNode | null {
  for (const node of nodes) {
    if (node.path === path) return node;
    if (node.children) {
      const found = findNode(node.children, path);
      if (found) return found;
    }
  }
  return null;
}

/**
 * Sort entries: directories first, then alphabetically
 * @param entries - Unsorted file entries
 * @returns Sorted entries
 */
export function sortEntries<T extends { isDir: boolean; name: string }>(entries: T[]): T[] {
  return entries.sort((a, b) => {
    if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
}

/**
 * Get file icon based on extension
 * @param name - File name
 * @returns Icon string representation
 */
export function getFileIcon(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  const map: Record<string, string> = {
    ts: '[ts]', tsx: '[tsx]', js: '[js]', jsx: '[jsx]',
    svelte: '[sv]', html: '[html]', css: '[css]',
    json: '[{}]', yaml: '[yaml]', yml: '[yml]',
    md: '[md]', txt: '[txt]', sh: '[sh]',
    py: '[py]', rs: '[rs]', go: '[go]',
    png: '[img]', jpg: '[img]', svg: '[svg]',
  };
  return map[ext] ?? '[f]';
}

/**
 * Calculate insert index for new file/folder inline edit
 * @param visibleNodes - Current visible nodes
 * @param inlineEdit - Inline edit state
 * @returns Index where to insert the new node
 */
export function calculateInlineEditIndex(
  visibleNodes: TreeNode[],
  inlineEdit: { mode: string; parentPath: string; oldPath?: string; depth: number }
): number {
  if (inlineEdit.mode === 'rename' && inlineEdit.oldPath) {
    return visibleNodes.findIndex((n) => n.path === inlineEdit.oldPath);
  }

  // For new file/folder, insert after the parent
  const parentIdx = visibleNodes.findIndex((n) => n.path === inlineEdit.parentPath);
  if (parentIdx === -1) return visibleNodes.length;

  // Find the last child of this parent at appropriate depth
  let insertIdx = parentIdx + 1;
  while (insertIdx < visibleNodes.length && visibleNodes[insertIdx].depth > inlineEdit.depth - 1) {
    insertIdx++;
  }
  return insertIdx;
}
