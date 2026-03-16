<script lang="ts">
  // FileTree: interactive file explorer with context menu, inline rename/create,
  // selection, double-click open, and full CRUD operations.
  import { onMount } from 'svelte';
  import type { EventBus } from '../../../ipc/types';
  import FileTreeContextMenu from './FileTreeContextMenu.svelte';
  import ConfirmDialog from './ConfirmDialog.svelte';
  import {
    handleCreateFile, handleCreateFolder, handleDelete, handleRename,
    handleCopyPath, handleCopyRelativePath, handleSetClipboard, handlePaste,
    getClipboard,
  } from './FileTreeActions';

  interface Props {
    rootPath?: string;
    onOpenFile?: (path: string) => void;
    bus?: EventBus;
  }

  const { rootPath = '/', onOpenFile, bus }: Props = $props();

  interface TreeNode {
    name: string;
    path: string;
    isDir: boolean;
    depth: number;
    children: TreeNode[] | null;
    expanded: boolean;
    parentPath: string | null;
  }

  let allNodes = $state<TreeNode[]>([]);
  let loading = $state(false);
  let error = $state<string | null>(null);
  let selectedPath = $state<string | null>(null);

  // Context menu state
  let ctxMenu = $state<{ visible: boolean; x: number; y: number; node: TreeNode | null }>({
    visible: false, x: 0, y: 0, node: null,
  });

  // Inline edit state (rename or new file/folder)
  let inlineEdit = $state<{
    parentPath: string;
    depth: number;
    isDir: boolean;
    mode: 'rename' | 'new-file' | 'new-folder';
    oldPath?: string;
    initialValue: string;
  } | null>(null);

  // Confirm dialog state
  let confirmDlg = $state<{ visible: boolean; path: string; name: string }>({
    visible: false, path: '', name: '',
  });

  // Click debounce for single vs double click
  let clickTimer: ReturnType<typeof setTimeout> | null = null;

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

  async function fetchChildren(dirPath: string, depth: number): Promise<TreeNode[]> {
    const res = await fetch(`/api/fs/list?path=${encodeURIComponent(dirPath)}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json() as {
      ok: boolean;
      data?: Array<{ name: string; path: string; type: string }>;
    };
    if (!json.ok || !json.data) return [];
    return json.data
      .map((entry) => ({
        name: entry.name,
        path: entry.path,
        isDir: entry.type === 'directory',
      }))
      .sort((a, b) => {
        if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
        return a.name.localeCompare(b.name);
      })
      .map((entry) => ({
        ...entry,
        depth,
        children: null,
        expanded: false,
        parentPath: dirPath,
      }));
  }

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

  async function toggleExpand(node: TreeNode) {
    if (node.expanded) {
      node.expanded = false;
      allNodes = [...allNodes];
      return;
    }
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

  async function refreshNode(parentPath: string) {
    if (parentPath === rootPath) {
      await loadRoot();
      return;
    }
    const parent = findNode(allNodes, parentPath);
    if (parent && parent.isDir) {
      try {
        parent.children = await fetchChildren(parent.path, parent.depth + 1);
        parent.expanded = true;
        allNodes = [...allNodes];
      } catch {
        // best effort
      }
    }
  }

  // Single click: debounced — after 250ms expands folder or selects file.
  // Double click cancels the pending single-click action.
  function handleClick(node: TreeNode) {
    if (clickTimer) { clearTimeout(clickTimer); clickTimer = null; }
    clickTimer = setTimeout(() => {
      clickTimer = null;
      selectedPath = node.path;
      if (node.isDir) {
        toggleExpand(node);
      }
    }, 250);
  }

  // Double click: immediate — folders expand/collapse, files open in editor.
  function handleDoubleClick(node: TreeNode) {
    if (clickTimer) { clearTimeout(clickTimer); clickTimer = null; }
    selectedPath = node.path;
    if (node.isDir) {
      toggleExpand(node);
    } else {
      onOpenFile?.(node.path);
    }
  }

  // Context menu — use viewport coords (fixed positioning escapes overflow clipping)
  function handleContextMenu(e: MouseEvent) {
    e.preventDefault();
    const x = e.clientX;
    const y = e.clientY;

    const target = (e.target as HTMLElement).closest('[data-node-path]') as HTMLElement | null;
    if (target) {
      const nodePath = target.dataset.nodePath!;
      const node = findNode(allNodes, nodePath);
      if (node) {
        selectedPath = node.path;
        ctxMenu = { visible: true, x, y, node };
        return;
      }
    }
    // Right-click on empty space
    ctxMenu = { visible: true, x, y, node: null };
  }

  function closeCtxMenu() {
    ctxMenu = { ...ctxMenu, visible: false };
  }

  function ctxTargetType(): 'file' | 'folder' | 'empty' {
    if (!ctxMenu.node) return 'empty';
    return ctxMenu.node.isDir ? 'folder' : 'file';
  }

  function getContextDir(): string {
    if (!ctxMenu.node) return rootPath;
    return ctxMenu.node.isDir ? ctxMenu.node.path : (ctxMenu.node.parentPath ?? rootPath);
  }

  async function handleMenuAction(action: string) {
    const node = ctxMenu.node;
    const contextDir = getContextDir();

    switch (action) {
      case 'open':
        if (node && !node.isDir) onOpenFile?.(node.path);
        else if (node?.isDir) toggleExpand(node);
        break;
      case 'open-terminal':
        if (node) {
          const dir = node.isDir ? node.path : (node.parentPath ?? rootPath);
          bus?.emit('app:launch', { appId: 'terminal', args: { cwd: dir } });
        }
        break;
      case 'copy-path':
        if (node) handleCopyPath(node.path, bus);
        break;
      case 'copy-relative-path':
        if (node) handleCopyRelativePath(node.path, rootPath, bus);
        break;
      case 'rename':
        if (node) {
          inlineEdit = {
            parentPath: node.parentPath ?? rootPath,
            depth: node.depth,
            isDir: node.isDir,
            mode: 'rename',
            oldPath: node.path,
            initialValue: node.name,
          };
        }
        break;
      case 'copy':
        if (node) handleSetClipboard(node.path, 'copy');
        break;
      case 'cut':
        if (node) handleSetClipboard(node.path, 'cut');
        break;
      case 'paste':
        await handlePaste(contextDir, bus, () => refreshNode(contextDir));
        break;
      case 'delete':
        if (node) {
          confirmDlg = { visible: true, path: node.path, name: node.name };
        }
        break;
      case 'new-file':
        inlineEdit = {
          parentPath: contextDir,
          depth: node ? (node.isDir ? node.depth + 1 : node.depth) : 0,
          isDir: false,
          mode: 'new-file',
          initialValue: '',
        };
        if (node?.isDir && !node.expanded) await toggleExpand(node);
        break;
      case 'new-folder':
        inlineEdit = {
          parentPath: contextDir,
          depth: node ? (node.isDir ? node.depth + 1 : node.depth) : 0,
          isDir: true,
          mode: 'new-folder',
          initialValue: '',
        };
        if (node?.isDir && !node.expanded) await toggleExpand(node);
        break;
      case 'expand-collapse':
        if (node?.isDir) toggleExpand(node);
        break;
      case 'refresh':
        await loadRoot();
        break;
    }
  }

  async function commitInlineEdit(value: string) {
    if (!inlineEdit || !value.trim()) {
      inlineEdit = null;
      return;
    }
    const name = value.trim();
    const parentPath = inlineEdit.parentPath;

    if (inlineEdit.mode === 'rename' && inlineEdit.oldPath) {
      await handleRename(inlineEdit.oldPath, name, bus, () => refreshNode(parentPath));
    } else if (inlineEdit.mode === 'new-file') {
      await handleCreateFile(parentPath, name, bus, () => refreshNode(parentPath));
    } else if (inlineEdit.mode === 'new-folder') {
      await handleCreateFolder(parentPath, name, bus, () => refreshNode(parentPath));
    }
    inlineEdit = null;
  }

  function cancelInlineEdit() {
    inlineEdit = null;
  }

  async function confirmDelete() {
    if (!confirmDlg.path) return;
    const parentPath = confirmDlg.path.split('/').slice(0, -1).join('/') || rootPath;
    await handleDelete(confirmDlg.path, bus, () => refreshNode(parentPath));
    confirmDlg = { visible: false, path: '', name: '' };
  }

  function cancelDelete() {
    confirmDlg = { visible: false, path: '', name: '' };
  }

  // Inline input auto-focus action
  function focusSelectAll(node: HTMLInputElement) {
    node.focus();
    node.select();
  }

  // Portal action: moves DOM node to document.body to escape stacking contexts
  function portal(node: HTMLElement) {
    document.body.appendChild(node);
    return { destroy() { node.remove(); } };
  }

  // Determine where to show inline edit row
  function inlineEditIndex(): number {
    if (!inlineEdit) return -1;
    if (inlineEdit.mode === 'rename') {
      return visibleNodes.findIndex((n) => n.path === inlineEdit!.oldPath);
    }
    // For new file/folder, insert after the parent (if expanded) at the correct depth
    const parentIdx = visibleNodes.findIndex((n) => n.path === inlineEdit!.parentPath);
    if (parentIdx === -1) return visibleNodes.length; // root level: append at end
    // Find the last child of this parent at appropriate depth
    let insertIdx = parentIdx + 1;
    while (insertIdx < visibleNodes.length && visibleNodes[insertIdx].depth > inlineEdit!.depth - 1) {
      insertIdx++;
    }
    return insertIdx;
  }

  onMount(loadRoot);
</script>

<div class="file-tree" role="region" aria-label="File tree" oncontextmenu={handleContextMenu}>
  <div class="file-tree-toolbar">
    <span class="file-tree-title">Files</span>
    <button
      class="file-tree-refresh"
      onclick={loadRoot}
      disabled={loading}
      aria-label="Refresh file tree"
      title="Refresh"
    >&#8635;</button>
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
      {#each visibleNodes as node, i (node.path)}
        {#if inlineEdit && inlineEdit.mode === 'rename' && inlineEdit.oldPath === node.path}
          <li class="file-tree-node">
            <div class="file-tree-node-btn" style="padding-left: {8 + node.depth * 14}px">
              {#if node.isDir}
                <span class="file-tree-node-arrow" aria-hidden="true">&#9656;</span>
                <span class="file-tree-node-icon" aria-hidden="true">[d]</span>
              {:else}
                <span class="file-tree-node-arrow file-tree-node-arrow--spacer" aria-hidden="true"></span>
                <span class="file-tree-node-icon" aria-hidden="true">{fileIcon(node.name)}</span>
              {/if}
              <input
                class="file-tree-inline-input"
                type="text"
                value={inlineEdit.initialValue}
                use:focusSelectAll
                onblur={(e) => commitInlineEdit((e.currentTarget as HTMLInputElement).value)}
                onkeydown={(e) => {
                  if (e.key === 'Enter') { e.preventDefault(); commitInlineEdit((e.currentTarget as HTMLInputElement).value); }
                  if (e.key === 'Escape') { e.preventDefault(); cancelInlineEdit(); }
                }}
              />
            </div>
          </li>
        {:else}
          {#if inlineEdit && inlineEdit.mode !== 'rename' && i === inlineEditIndex()}
            <li class="file-tree-node">
              <div class="file-tree-node-btn" style="padding-left: {8 + inlineEdit.depth * 14}px">
                <span class="file-tree-node-arrow file-tree-node-arrow--spacer" aria-hidden="true"></span>
                <span class="file-tree-node-icon" aria-hidden="true">{inlineEdit.isDir ? '[d]' : '[+]'}</span>
                <input
                  class="file-tree-inline-input"
                  type="text"
                  placeholder={inlineEdit.mode === 'new-folder' ? 'New folder...' : 'New file...'}
                  use:focusSelectAll
                  onblur={(e) => commitInlineEdit((e.currentTarget as HTMLInputElement).value)}
                  onkeydown={(e) => {
                    if (e.key === 'Enter') { e.preventDefault(); commitInlineEdit((e.currentTarget as HTMLInputElement).value); }
                    if (e.key === 'Escape') { e.preventDefault(); cancelInlineEdit(); }
                  }}
                />
              </div>
            </li>
          {/if}
          <li
            class="file-tree-node"
            class:file-tree-node--dir={node.isDir}
            class:file-tree-node--file={!node.isDir}
            class:file-tree-node--selected={selectedPath === node.path}
            role="treeitem"
            aria-expanded={node.isDir ? node.expanded : undefined}
            aria-selected={selectedPath === node.path}
            aria-level={node.depth + 1}
            data-node-path={node.path}
          >
            <button
              class="file-tree-node-btn"
              onclick={() => handleClick(node)}
              ondblclick={() => handleDoubleClick(node)}
              aria-label="{node.isDir ? (node.expanded ? 'Collapse' : 'Expand') : 'Open'} {node.name}"
              title={node.path}
              style="padding-left: {8 + node.depth * 14}px"
            >
              {#if node.isDir}
                <span class="file-tree-node-arrow" aria-hidden="true">{node.expanded ? '\u25BE' : '\u25B8'}</span>
                <span class="file-tree-node-icon" aria-hidden="true">[d]</span>
              {:else}
                <span class="file-tree-node-arrow file-tree-node-arrow--spacer" aria-hidden="true"></span>
                <span class="file-tree-node-icon" aria-hidden="true">{fileIcon(node.name)}</span>
              {/if}
              <span class="file-tree-node-name">{node.name}</span>
            </button>
          </li>
        {/if}
      {/each}
      {#if inlineEdit && inlineEdit.mode !== 'rename' && inlineEditIndex() >= visibleNodes.length}
        <li class="file-tree-node">
          <div class="file-tree-node-btn" style="padding-left: {8 + inlineEdit.depth * 14}px">
            <span class="file-tree-node-arrow file-tree-node-arrow--spacer" aria-hidden="true"></span>
            <span class="file-tree-node-icon" aria-hidden="true">{inlineEdit.isDir ? '[d]' : '[+]'}</span>
            <input
              class="file-tree-inline-input"
              type="text"
              placeholder={inlineEdit.mode === 'new-folder' ? 'New folder...' : 'New file...'}
              use:focusSelectAll
              onblur={(e) => commitInlineEdit((e.currentTarget as HTMLInputElement).value)}
              onkeydown={(e) => {
                if (e.key === 'Enter') { e.preventDefault(); commitInlineEdit((e.currentTarget as HTMLInputElement).value); }
                if (e.key === 'Escape') { e.preventDefault(); cancelInlineEdit(); }
              }}
            />
          </div>
        </li>
      {/if}
    </ul>
  {/if}

  <div use:portal>
    <FileTreeContextMenu
      visible={ctxMenu.visible}
      x={ctxMenu.x}
      y={ctxMenu.y}
      targetType={ctxTargetType()}
      hasClipboard={getClipboard() !== null}
      onAction={handleMenuAction}
      onClose={closeCtxMenu}
    />
  </div>

  <div use:portal>
    <ConfirmDialog
      visible={confirmDlg.visible}
      title="Delete {confirmDlg.name}?"
      message="This action cannot be undone. The item will be permanently deleted."
      confirmLabel="Delete"
      danger={true}
      onConfirm={confirmDelete}
      onCancel={cancelDelete}
    />
  </div>
</div>

<style>
  .file-tree {
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow: hidden;
    position: relative;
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

  .file-tree-refresh:hover { background: var(--os-surface); }
  .file-tree-refresh:disabled { opacity: 0.4; cursor: not-allowed; }
  .file-tree-refresh:focus-visible { outline: 2px solid var(--os-accent); outline-offset: 1px; }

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

  .file-tree-error-msg { font-size: 12px; color: var(--os-error); }

  .file-tree-retry {
    padding: 3px 10px;
    font-size: 11px;
    border: 1px solid var(--os-error);
    border-radius: 4px;
    background: transparent;
    color: var(--os-error);
    cursor: pointer;
  }

  .file-tree-retry:hover { background: color-mix(in srgb, var(--os-error) 10%, transparent); }
  .file-tree-retry:focus-visible { outline: 2px solid var(--os-error); outline-offset: 1px; }

  .file-tree-list {
    flex: 1;
    overflow-y: auto;
    list-style: none;
    margin: 0;
    padding: 4px 0;
  }

  .file-tree-node { display: block; }

  .file-tree-node--selected > .file-tree-node-btn {
    background: var(--ms-orange-dim, rgba(242, 101, 34, 0.10));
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

  .file-tree-node-btn:hover { background: var(--os-surface); }
  .file-tree-node-btn:focus-visible { outline: 2px solid var(--os-accent); outline-offset: -2px; }

  .file-tree-node-arrow {
    font-size: 9px;
    color: var(--os-text-secondary, #888);
    flex-shrink: 0;
    width: 10px;
    display: inline-block;
  }

  .file-tree-node-arrow--spacer { visibility: hidden; }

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

  .file-tree-node--dir .file-tree-node-name { font-weight: 600; }

  .file-tree-inline-input {
    flex: 1;
    min-width: 0;
    font-size: 12px;
    padding: 1px 4px;
    border: 1px solid var(--ms-orange-border, rgba(242,101,34,0.4));
    border-radius: 3px;
    background: var(--ms-bg, #F9FAFB);
    color: var(--ms-text, #18181B);
    outline: none;
    font-family: inherit;
  }

  .file-tree-inline-input:focus {
    border-color: var(--ms-orange, #F26522);
    box-shadow: 0 0 0 2px rgba(242, 101, 34, 0.15);
  }
</style>
