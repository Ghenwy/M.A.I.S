/**
 * FileTree data fetching and management
 * Separated from UI concerns
 */

import type { TreeNode } from './types';
import { sortEntries } from './TreeFilter';

export async function fetchChildren(dirPath: string, depth: number): Promise<TreeNode[]> {
  const res = await fetch(`/api/fs/list?path=${encodeURIComponent(dirPath)}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json() as {
    ok: boolean;
    data?: Array<{ name: string; path: string; type: string }>;
  };
  if (!json.ok || !json.data) return [];
  return sortEntries(
    json.data.map((entry) => ({
      name: entry.name,
      path: entry.path,
      isDir: entry.type === 'directory',
    }))
  ).map((entry) => ({
    ...entry,
    depth,
    children: null,
    expanded: false,
    parentPath: dirPath,
  }));
}
