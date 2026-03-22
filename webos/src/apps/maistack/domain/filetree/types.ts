/**
 * FileTree domain types
 * Pure TypeScript - NO Svelte imports
 */

export interface TreeNode {
  name: string;
  path: string;
  isDir: boolean;
  depth: number;
  children: TreeNode[] | null;
  expanded: boolean;
  parentPath: string | null;
}

export interface FileTreeState {
  allNodes: TreeNode[];
  loading: boolean;
  error: string | null;
  selectedPath: string | null;
}

export type InlineEditMode = 'rename' | 'new-file' | 'new-folder';

export interface InlineEditState {
  parentPath: string;
  depth: number;
  isDir: boolean;
  mode: InlineEditMode;
  oldPath?: string;
  initialValue: string;
}

export type ContextMenuTarget = 'file' | 'folder' | 'empty';
