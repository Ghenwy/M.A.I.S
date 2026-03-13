<script lang="ts">
  // FileTree: reads file tree from /api/fs/list and renders expandable directory structure.
  // Click on file -> calls onOpenFile. Refresh button reloads tree.
  // Loading, error, and empty states all handled.
  // Renders a flat list of visible nodes to avoid recursive component complexity.

  import { onMount } from 'svelte';

  interface Props {
    rootPath?: string;
    onOpenFile?: (path: string) => void;
  }

  const { rootPath = '/', onOpenFile }: Props = $props();

  interface TreeNode {
    name: string;
    path: string;
    isDir: boolean;
    depth: number;
    children: TreeNode[] | null; // null = not loaded yet
    expanded: boolean;
    parentPath: string | null;
  }

  let allNodes = $state<TreeNode[]>([]);
  let loading = $state(false);
  let error = $state<string | null>(null);

  function fileIcon(name: string): string {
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

  async function fetchChildren(path: string, depth: number): Promise<TreeNode[]> {
    const res = await fetch(`/api/fs/list?path=${encodeURIComponent(path)}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json() as {
      ok: boolean;
      data?: Array<{ name: string; path: string; isDir: boolean }>;
    };
    if (!json.ok || !json.data) return [];
    return json.data
      .sort((a, b) => {
        if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
        return a.name.localeCompare(b.name);
      })
      .map((entry) => ({
        name: entry.name,
        path: entry.path,
        isDir: entry.isDir,
        depth,
        children: null,
        expanded: false,
        parentPath: path,
      }));
  }

  // Flat visible list derived from tree structure (only expanded nodes shown)
  function buildVisible(nodes: TreeNode[]): TreeNode[] {
    const result: TreeNode[] = [];
    for (const node of nodes) {
      result.push(node);
      if (node.isDir && node.expanded && node.children) {
        result.push(...buildVisible(node.children));
      }
    }
    return result;
  }

  const visibleNodes = $derived(buildVisible(allNodes));

  async function loadRoot() {
    loading = true;
    error = null;
    allNodes = [];
    try {
      allNodes = await fetchChildren(rootPath, 0);
    } catch (err: unknown) {
      error = err instanceof Error ? err.message : 'Failed to load files';
    } finally {
      loading = false;
    }
  }

  // Find a node by path (recursive search through children)
  function findNode(nodes: TreeNode[], path: string): TreeNode | null {
    for (const node of nodes) {
      if (node.path === path) return node;
      if (node.children) {
        const found = findNode(node.children, path);
        if (found) return found;
      }
    }
    return null;
  }

  async function toggleNode(nodePath: string) {
    const node = findNode(allNodes, nodePath);
    if (!node) return;

    if (!node.isDir) {
      onOpenFile?.(node.path);
      return;
    }

    if (node.expanded) {
      node.expanded = false;
      // Force reactivity update
      allNodes = [...allNodes];
      return;
    }

    // Load children lazily
    if (node.children === null) {
      try {
        node.children = await fetchChildren(node.path, node.depth + 1);
      } catch {
        node.children = [];
      }
    }
    node.expanded = true;
    allNodes = [...allNodes];
  }

  onMount(loadRoot);
</script>

<div class="file-tree" role="region" aria-label="File tree">
  <div class="file-tree-toolbar">
    <span class="file-tree-title">Files</span>
    <button
      class="file-tree-refresh"
      onclick={loadRoot}
      disabled={loading}
      aria-label="Refresh file tree"
      title="Refresh"
    >
      &#8635;
    </button>
  </div>

  {#if loading}
    <div class="file-tree-loading" aria-live="polite">Loading...</div>
  {:else if error}
    <div class="file-tree-error" role="alert">
      <div class="file-tree-error-msg">{error}</div>
      <button class="file-tree-retry" onclick={loadRoot}>Retry</button>
    </div>
  {:else if allNodes.length === 0}
    <div class="file-tree-empty">No files found</div>
  {:else}
    <ul class="file-tree-list" role="tree" aria-label="File system">
      {#each visibleNodes as node (node.path)}
        <li
          class="file-tree-node"
          class:file-tree-node--dir={node.isDir}
          class:file-tree-node--file={!node.isDir}
          role="treeitem"
          aria-expanded={node.isDir ? node.expanded : undefined}
          aria-selected="false"
          aria-level={node.depth + 1}
        >
          <button
            class="file-tree-node-btn"
            onclick={() => toggleNode(node.path)}
            aria-label="{node.isDir ? (node.expanded ? 'Collapse' : 'Expand') : 'Open'} {node.name}"
            title={node.path}
            style="padding-left: {8 + node.depth * 14}px"
          >
            {#if node.isDir}
              <span class="file-tree-node-arrow" aria-hidden="true">{node.expanded ? '&#9662;' : '&#9656;'}</span>
              <span class="file-tree-node-icon" aria-hidden="true">[d]</span>
            {:else}
              <span class="file-tree-node-arrow file-tree-node-arrow--spacer" aria-hidden="true"></span>
              <span class="file-tree-node-icon" aria-hidden="true">{fileIcon(node.name)}</span>
            {/if}
            <span class="file-tree-node-name">{node.name}</span>
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  .file-tree {
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow: hidden;
  }

  .file-tree-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 6px 10px;
    border-bottom: 1px solid var(--os-border);
    flex-shrink: 0;
  }

  .file-tree-title {
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--os-text-secondary, #888);
  }

  .file-tree-refresh {
    padding: 2px 6px;
    border: 1px solid var(--os-border);
    border-radius: 4px;
    background: transparent;
    color: var(--os-text-secondary, #888);
    cursor: pointer;
    font-size: 14px;
    line-height: 1;
    transition: background 0.15s;
  }

  .file-tree-refresh:hover {
    background: var(--os-surface);
  }

  .file-tree-refresh:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .file-tree-refresh:focus-visible {
    outline: 2px solid var(--os-accent);
    outline-offset: 1px;
  }

  .file-tree-loading,
  .file-tree-empty {
    padding: 16px 12px;
    font-size: 12px;
    color: var(--os-text-secondary, #888);
    text-align: center;
  }

  .file-tree-error {
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    align-items: flex-start;
  }

  .file-tree-error-msg {
    font-size: 12px;
    color: var(--os-error);
  }

  .file-tree-retry {
    padding: 3px 10px;
    font-size: 11px;
    border: 1px solid var(--os-error);
    border-radius: 4px;
    background: transparent;
    color: var(--os-error);
    cursor: pointer;
  }

  .file-tree-retry:hover {
    background: color-mix(in srgb, var(--os-error) 10%, transparent);
  }

  .file-tree-retry:focus-visible {
    outline: 2px solid var(--os-error);
    outline-offset: 1px;
  }

  .file-tree-list {
    flex: 1;
    overflow-y: auto;
    list-style: none;
    margin: 0;
    padding: 4px 0;
  }

  .file-tree-node {
    display: block;
  }

  .file-tree-node-btn {
    display: flex;
    align-items: center;
    gap: 4px;
    padding-top: 2px;
    padding-bottom: 2px;
    padding-right: 6px;
    background: transparent;
    border: none;
    cursor: pointer;
    width: 100%;
    text-align: left;
    font-size: 12px;
    color: var(--os-text);
    border-radius: 4px;
    transition: background 0.1s;
    white-space: nowrap;
    overflow: hidden;
  }

  .file-tree-node-btn:hover {
    background: var(--os-surface);
  }

  .file-tree-node-btn:focus-visible {
    outline: 2px solid var(--os-accent);
    outline-offset: -2px;
  }

  .file-tree-node-arrow {
    font-size: 9px;
    color: var(--os-text-secondary, #888);
    flex-shrink: 0;
    width: 10px;
    display: inline-block;
  }

  .file-tree-node-arrow--spacer {
    visibility: hidden;
  }

  .file-tree-node-icon {
    font-size: 10px;
    color: var(--os-text-secondary, #888);
    flex-shrink: 0;
    font-family: monospace;
  }

  .file-tree-node-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    flex: 1;
  }

  .file-tree-node--dir .file-tree-node-name {
    font-weight: 600;
  }
</style>
