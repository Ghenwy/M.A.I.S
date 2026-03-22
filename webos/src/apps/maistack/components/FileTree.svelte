<script lang="ts">
  // FileTree: interactive file explorer with context menu, inline rename/create,
  // selection, double-click open, and full CRUD operations.
  import { onMount } from 'svelte';
  import type { EventBus } from '../../../ipc/types';
  import FileTreeContextMenu from './FileTreeContextMenu.svelte';
  import ConfirmDialog from './ConfirmDialog.svelte';
  import FileTreeToolbar from './FileTreeToolbar.svelte';
  import FileTreeList from './FileTreeList.svelte';
  import FileTreeStateView from './FileTreeStateView.svelte';
  import { portal } from './portal';
  import { getClipboard } from './FileTreeActions';
  import type { TreeNode, InlineEditState } from '../domain/filetree/types';
  import {
    buildVisibleNodes, findNode
  } from '../domain/filetree/TreeFilter';
  import { fetchChildren } from '../domain/filetree/useFileTreeData';
  import {
    createMenuHandler,
    type MenuHandlerDependencies,
  } from '../domain/filetree/useFileTreeMenu';
  import {
    handleContextMenu,
    getContextMenuTargetType,
    type ContextMenuState,
  } from '../domain/filetree/useFileTreeInteractions';
  import { createClickHandlers } from '../domain/filetree/useFileTreeClick';
  import {
    confirmDelete as confirmDeleteAction,
    cancelDelete as cancelDeleteAction,
    type DeleteDialogState,
  } from '../domain/filetree/useFileTreeDelete';
  import {
    commitInlineEdit as commitInlineEditAction,
    cancelInlineEdit as cancelInlineEditAction,
  } from '../domain/filetree/useFileTreeInlineEdit';
  import './filetree.css';

  interface Props {
    rootPath?: string;
    onOpenFile?: (path: string) => void;
    bus?: EventBus;
  }

  const { rootPath = '/', onOpenFile, bus }: Props = $props();

  let allNodes = $state<TreeNode[]>([]);
  let loading = $state(false);
  let error = $state<string | null>(null);
  let selectedPath = $state<string | null>(null);

  // Context menu state
  let ctxMenu = $state<ContextMenuState>({
    visible: false, x: 0, y: 0, node: null,
  });

  // Inline edit state (rename or new file/folder)
  let inlineEdit = $state<InlineEditState | null>(null);

  // Confirm dialog state
  let confirmDlg = $state<DeleteDialogState>({
    visible: false, path: '', name: '',
  });

  const visibleNodes = $derived(buildVisibleNodes(allNodes));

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

  async function toggleExpand(node: TreeNode) {
    if (node.expanded) {
      node.expanded = false;
      allNodes = [...allNodes];
      return;
    }
    if (node.children === null) {
      try {
        node.children = await fetchChildren(node.path, node.depth + 1);
      } catch (err) {
        console.warn('[FileTree] toggleExpand fetch failed:', err instanceof Error ? err.message : String(err));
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
      } catch (err) {
        console.warn('[FileTree] refreshNode fetch failed:', err instanceof Error ? err.message : String(err));
      }
    }
  }

  const menuDeps = $derived<MenuHandlerDependencies>({
    rootPath,
    bus,
    onOpenFile,
    toggleExpand,
    refreshNode,
    setInlineEdit: (edit) => { inlineEdit = edit; },
    setConfirmDialog: (dlg) => { confirmDlg = dlg; },
  });

  const clickHandlers = $derived(
    createClickHandlers(
      (path) => { selectedPath = path; },
      toggleExpand,
      onOpenFile
    )
  );

  function onContextMenu(e: MouseEvent) {
    ctxMenu = handleContextMenu(e, allNodes, (path) => { selectedPath = path; });
  }

  function closeCtxMenu() {
    ctxMenu = { ...ctxMenu, visible: false };
  }

  async function handleMenuAction(action: string) {
    const handler = createMenuHandler(ctxMenu.node, menuDeps);
    await handler(action);
  }

  async function commitInlineEdit(value: string) {
    inlineEdit = await commitInlineEditAction(inlineEdit, value, { bus, refreshNode });
  }

  function cancelInlineEdit() {
    inlineEdit = cancelInlineEditAction();
  }

  async function confirmDelete() {
    confirmDlg = await confirmDeleteAction(confirmDlg, rootPath, bus, refreshNode);
  }

  function cancelDelete() {
    confirmDlg = cancelDeleteAction();
  }

  onMount(loadRoot);
</script>

<div class="file-tree" role="region" aria-label="File tree" oncontextmenu={onContextMenu} data-testid="file-tree">
  <FileTreeToolbar loading={loading} onRefresh={loadRoot} />

  <FileTreeStateView
    loading={loading}
    error={error}
    isEmpty={allNodes.length === 0}
    onRetry={loadRoot}
  />

  {#if !loading && !error && allNodes.length > 0}
    <FileTreeList
      visibleNodes={visibleNodes}
      selectedPath={selectedPath}
      inlineEdit={inlineEdit}
      onClick={clickHandlers.handleClick}
      onDoubleClick={clickHandlers.handleDoubleClick}
      onInlineEditCommit={commitInlineEdit}
      onInlineEditCancel={cancelInlineEdit}
    />
  {/if}

  <div use:portal>
    <FileTreeContextMenu
      visible={ctxMenu.visible}
      x={ctxMenu.x}
      y={ctxMenu.y}
      targetType={getContextMenuTargetType(ctxMenu)}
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
