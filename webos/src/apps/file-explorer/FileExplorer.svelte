<script lang="ts">
  import { onMount, onDestroy, tick } from 'svelte';
  import type { VirtualFileSystem } from '../../vfs/types';
  import type { EventBus } from '../../ipc/types';
  import Sidebar from './Sidebar.svelte';
  import FileList from './FileList.svelte';
  import FileGrid from './FileGrid.svelte';
  import FileExplorerToolbar from './FileExplorerToolbar.svelte';
  import { constrainContextMenuPosition } from '../../utils/contextMenuPosition';
  import ContextMenuOverlay from './ContextMenuOverlay.svelte';
  import ConfirmDialog from '../../components/ConfirmDialog.svelte';
  import { FileExplorerState } from './fileExplorerState.svelte';

  interface Props {
    vfs: VirtualFileSystem;
    bus: EventBus;
  }

  const { vfs, bus }: Props = $props();

  let s = $state<FileExplorerState | null>(null);

  let containerEl: HTMLDivElement | null = $state(null);
  let contextMenuEl: HTMLDivElement | null = $state(null);
  let inlineInputEl: HTMLInputElement | null = $state(null);
  let adjustedContextMenuPos = $state({ x: 0, y: 0 });

  let unsubscribeVfsChange: (() => void) | null = null;

  function bindExplorerSurface(node: HTMLDivElement): { destroy(): void } {
    const handleKeydown = (event: KeyboardEvent) => {
      s?.handleContainerKeydown(event);
    };
    const handleContextMenu = (event: MouseEvent) => {
      if (!s) return;
      s.handleContainerContextMenu(event, node);
    };
    const handlePointerDown = () => {
      node.focus();
    };

    node.addEventListener('keydown', handleKeydown);
    node.addEventListener('contextmenu', handleContextMenu);
    node.addEventListener('pointerdown', handlePointerDown);

    return {
      destroy() {
        node.removeEventListener('keydown', handleKeydown);
        node.removeEventListener('contextmenu', handleContextMenu);
        node.removeEventListener('pointerdown', handlePointerDown);
      },
    };
  }

  $effect(() => {
    if (s?.inlineInput.active && inlineInputEl) {
      inlineInputEl.focus();
    }
  });

  $effect(() => {
    if (!s) return;
    const explorer = s;
    const visible = explorer.contextMenu.visible && explorer.contextMenu.entry !== null;
    adjustedContextMenuPos = { x: explorer.contextMenu.x, y: explorer.contextMenu.y };
    void explorer.quickAccessPaths.length;

    if (!visible || !containerEl) return;

    void tick().then(() => {
      if (!containerEl || !contextMenuEl || !explorer.contextMenu.visible) return;
      const rect = contextMenuEl.getBoundingClientRect();
      adjustedContextMenuPos = constrainContextMenuPosition(
        { x: explorer.contextMenu.x, y: explorer.contextMenu.y },
        { width: rect.width || contextMenuEl.offsetWidth, height: rect.height || contextMenuEl.offsetHeight },
        { width: containerEl.clientWidth, height: containerEl.clientHeight },
      );
      contextMenuEl.focus();
    });
  });

  function handleGlobalPointerDown(e: MouseEvent) {
    const explorer = s;
    if (!explorer?.contextMenu.visible) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('.file-explorer-context-menu')) return;
    explorer.closeContextMenu();
  }

  onMount(() => {
    const state = new FileExplorerState(vfs, bus);
    s = state;
    state.loadDirectory(state.currentPath, false);
    state.loadQuickAccess();

    unsubscribeVfsChange = vfs.on('vfs:change', () => {
      state.loadDirectory(state.currentPath, false);
    });

    document.addEventListener('mousedown', handleGlobalPointerDown, true);
  });

  onDestroy(() => {
    if (unsubscribeVfsChange) unsubscribeVfsChange();
    document.removeEventListener('mousedown', handleGlobalPointerDown, true);
  });
</script>

{#if s}
  {@const explorer = s as FileExplorerState}
  <div
    bind:this={containerEl}
    use:bindExplorerSurface
    class="file-explorer-container"
    role="application"
    tabindex="-1"
    aria-label="File Explorer"
  >
    <Sidebar
      currentPath={explorer.currentPath}
      quickAccessPaths={explorer.quickAccessPaths}
      onNavigate={(path) => explorer.handleNavigate(path)}
      onUnpin={(path) => explorer.unpinFromQuickAccess(path)}
    />

    <div class="main-content">
      <FileExplorerToolbar
        historyStack={explorer.historyStack}
        forwardStack={explorer.forwardStack}
        breadcrumbs={explorer.breadcrumbs}
        currentPath={explorer.currentPath}
        filterQuery={explorer.filterQuery}
        selectedEntriesSize={explorer.selectedEntries.size}
        viewMode={explorer.viewMode}
        inlineInput={explorer.inlineInput}
        onBack={() => explorer.handleBack()}
        onForward={() => explorer.handleForward()}
        onNavigate={(path) => explorer.loadDirectory(path)}
        onFilterChange={(q) => { explorer.filterQuery = q; }}
        onNewFolder={() => explorer.handleNewFolder()}
        onNewFile={() => explorer.handleNewFile()}
        onDelete={() => explorer.handleDelete()}
        onToggleView={() => explorer.toggleViewMode()}
        onSubmitInlineInput={() => explorer.submitInlineInput()}
        onCancelInlineInput={() => explorer.cancelInlineInput()}
        onInlineInputChange={(v) => { explorer.inlineInput = { ...explorer.inlineInput, value: v }; }}
        onInlineInputMount={(el) => { inlineInputEl = el; }}
      />

      {#if explorer.errorMessage}
        <div class="error-message">{explorer.errorMessage}</div>
      {/if}

      {#if explorer.isLoading}
        <div class="loading">Loading...</div>
      {:else if explorer.filteredEntries.length === 0 && !explorer.errorMessage}
        <div class="empty-state">This folder is empty</div>
      {:else if explorer.viewMode === 'list'}
        <FileList
          entries={explorer.filteredEntries}
          selectedEntries={explorer.selectedEntries}
          onNavigate={(path) => explorer.handleNavigate(path)}
          onSelectEntry={(path) => explorer.handleSelectEntry(path)}
          onSelectAll={() => explorer.handleSelectAll()}
          onOpenFile={(entry) => explorer.handleOpenFile(entry)}
        />
      {:else}
        <FileGrid
          entries={explorer.filteredEntries}
          selectedEntries={explorer.selectedEntries}
          onNavigate={(path) => explorer.handleNavigate(path)}
          onSelectEntry={(path) => explorer.handleSelectEntry(path)}
          onOpenFile={(entry) => explorer.handleOpenFile(entry)}
        />
      {/if}
    </div>

    {#if explorer.contextMenu.visible && explorer.contextMenu.entry}
      <ContextMenuOverlay
        entry={explorer.contextMenu.entry}
        x={adjustedContextMenuPos.x}
        y={adjustedContextMenuPos.y}
        isInQuickAccess={explorer.quickAccessPaths.includes(explorer.contextMenu.entry.path)}
        onClose={() => explorer.closeContextMenu()}
        onOpen={() => explorer.handleContextMenuOpen()}
        onOpenWithEditor={() => explorer.handleContextMenuOpenWithEditor()}
        onRename={() => explorer.handleContextMenuRename()}
        onDelete={() => explorer.handleContextMenuDelete()}
        onCopyPath={() => explorer.handleContextMenuCopyPath()}
        onPin={() => explorer.handleContextMenuPin()}
        onUnpin={() => explorer.handleContextMenuUnpin()}
        onMount={(el) => { contextMenuEl = el; }}
      />
    {/if}
  </div>

  <ConfirmDialog
    visible={explorer.confirmDialog.visible}
    title={explorer.confirmDialog.title}
    message={explorer.confirmDialog.message}
    confirmLabel="Delete"
    danger={true}
    onConfirm={explorer.confirmDialog.onConfirm}
    onCancel={() => { explorer.confirmDialog = { ...explorer.confirmDialog, visible: false }; }}
  />
{/if}

<style>
  .file-explorer-container { display: flex; height: 100%; background-color: var(--os-surface-base); color: var(--os-text-primary); font-family: var(--os-font-ui); position: relative; outline: none; }
  .main-content { flex: 1; display: flex; flex-direction: column; overflow: hidden; }
  .error-message { padding: var(--os-space-4); background-color: var(--os-error-subtle); color: var(--os-error); border-radius: var(--os-radius-sm); margin: var(--os-space-3); }
  .loading { display: flex; align-items: center; justify-content: center; flex: 1; color: var(--os-text-secondary); }
  .empty-state { display: flex; align-items: center; justify-content: center; flex: 1; color: var(--os-text-muted); font-size: var(--os-text-sm); }
</style>
