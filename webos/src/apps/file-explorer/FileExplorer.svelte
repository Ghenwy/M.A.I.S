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

  const props: Props = $props();

  // Props are stable app-lifecycle values (mounted once). State is initialized from initial values.
  // eslint-disable-next-line svelte/valid-compile -- intentional: vfs/bus never change after mount
  const s = new FileExplorerState(props.vfs, props.bus);

  let containerEl: HTMLDivElement | null = $state(null);
  let contextMenuEl: HTMLDivElement | null = $state(null);
  let inlineInputEl: HTMLInputElement | null = $state(null);
  let adjustedContextMenuPos = $state({ x: 0, y: 0 });

  let unsubscribeVfsChange: (() => void) | null = null;

  $effect(() => {
    if (s.inlineInput.active && inlineInputEl) {
      inlineInputEl.focus();
    }
  });

  $effect(() => {
    const visible = s.contextMenu.visible && s.contextMenu.entry !== null;
    adjustedContextMenuPos = { x: s.contextMenu.x, y: s.contextMenu.y };
    void s.quickAccessPaths.length;

    if (!visible || !containerEl) return;

    void tick().then(() => {
      if (!containerEl || !contextMenuEl || !s.contextMenu.visible) return;
      const rect = contextMenuEl.getBoundingClientRect();
      adjustedContextMenuPos = constrainContextMenuPosition(
        { x: s.contextMenu.x, y: s.contextMenu.y },
        { width: rect.width || contextMenuEl.offsetWidth, height: rect.height || contextMenuEl.offsetHeight },
        { width: containerEl.clientWidth, height: containerEl.clientHeight },
      );
      contextMenuEl.focus();
    });
  });

  function handleGlobalPointerDown(e: MouseEvent) {
    if (!s.contextMenu.visible) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('.file-explorer-context-menu')) return;
    s.closeContextMenu();
  }

  onMount(() => {
    s.loadDirectory(s.currentPath, false);
    s.loadQuickAccess();

    unsubscribeVfsChange = props.vfs.on('vfs:change', () => {
      s.loadDirectory(s.currentPath, false);
    });

    document.addEventListener('mousedown', handleGlobalPointerDown, true);
  });

  onDestroy(() => {
    if (unsubscribeVfsChange) unsubscribeVfsChange();
    document.removeEventListener('mousedown', handleGlobalPointerDown, true);
  });
</script>

<div
  bind:this={containerEl}
  class="file-explorer-container"
  onkeydown={(e) => s.handleContainerKeydown(e)}
  oncontextmenu={(e) => containerEl && s.handleContainerContextMenu(e, containerEl)}
  role="application"
  tabindex="0"
  aria-label="File Explorer"
>
  <Sidebar
    currentPath={s.currentPath}
    quickAccessPaths={s.quickAccessPaths}
    onNavigate={(path) => s.handleNavigate(path)}
    onUnpin={(path) => s.unpinFromQuickAccess(path)}
  />

  <div class="main-content">
    <FileExplorerToolbar
      historyStack={s.historyStack}
      forwardStack={s.forwardStack}
      breadcrumbs={s.breadcrumbs}
      currentPath={s.currentPath}
      filterQuery={s.filterQuery}
      selectedEntriesSize={s.selectedEntries.size}
      viewMode={s.viewMode}
      inlineInput={s.inlineInput}
      onBack={() => s.handleBack()}
      onForward={() => s.handleForward()}
      onNavigate={(path) => s.loadDirectory(path)}
      onFilterChange={(q) => { s.filterQuery = q; }}
      onNewFolder={() => s.handleNewFolder()}
      onNewFile={() => s.handleNewFile()}
      onDelete={() => s.handleDelete()}
      onToggleView={() => s.toggleViewMode()}
      onSubmitInlineInput={() => s.submitInlineInput()}
      onCancelInlineInput={() => s.cancelInlineInput()}
      onInlineInputChange={(v) => { s.inlineInput = { ...s.inlineInput, value: v }; }}
      onInlineInputMount={(el) => { inlineInputEl = el; }}
    />

    {#if s.errorMessage}
      <div class="error-message">{s.errorMessage}</div>
    {/if}

    {#if s.isLoading}
      <div class="loading">Loading...</div>
    {:else if s.filteredEntries.length === 0 && !s.errorMessage}
      <div class="empty-state">This folder is empty</div>
    {:else if s.viewMode === 'list'}
      <FileList
        entries={s.filteredEntries}
        selectedEntries={s.selectedEntries}
        onNavigate={(path) => s.handleNavigate(path)}
        onSelectEntry={(path) => s.handleSelectEntry(path)}
        onSelectAll={() => s.handleSelectAll()}
        onOpenFile={(entry) => s.handleOpenFile(entry)}
      />
    {:else}
      <FileGrid
        entries={s.filteredEntries}
        selectedEntries={s.selectedEntries}
        onNavigate={(path) => s.handleNavigate(path)}
        onSelectEntry={(path) => s.handleSelectEntry(path)}
        onOpenFile={(entry) => s.handleOpenFile(entry)}
      />
    {/if}
  </div>

  {#if s.contextMenu.visible && s.contextMenu.entry}
    <ContextMenuOverlay
      entry={s.contextMenu.entry}
      x={adjustedContextMenuPos.x}
      y={adjustedContextMenuPos.y}
      isInQuickAccess={s.quickAccessPaths.includes(s.contextMenu.entry.path)}
      onClose={() => s.closeContextMenu()}
      onOpen={() => s.handleContextMenuOpen()}
      onOpenWithEditor={() => s.handleContextMenuOpenWithEditor()}
      onRename={() => s.handleContextMenuRename()}
      onDelete={() => s.handleContextMenuDelete()}
      onCopyPath={() => s.handleContextMenuCopyPath()}
      onPin={() => s.handleContextMenuPin()}
      onUnpin={() => s.handleContextMenuUnpin()}
      onMount={(el) => { contextMenuEl = el; }}
    />
  {/if}
</div>

<ConfirmDialog
  visible={s.confirmDialog.visible}
  title={s.confirmDialog.title}
  message={s.confirmDialog.message}
  confirmLabel="Delete"
  danger={true}
  onConfirm={s.confirmDialog.onConfirm}
  onCancel={() => { s.confirmDialog = { ...s.confirmDialog, visible: false }; }}
/>

<style>
  .file-explorer-container { display: flex; height: 100%; background-color: var(--os-surface-base); color: var(--os-text-primary); font-family: var(--os-font-ui); position: relative; outline: none; }
  .main-content { flex: 1; display: flex; flex-direction: column; overflow: hidden; }
  .error-message { padding: var(--os-space-4); background-color: var(--os-error-subtle); color: var(--os-error); border-radius: var(--os-radius-sm); margin: var(--os-space-3); }
  .loading { display: flex; align-items: center; justify-content: center; flex: 1; color: var(--os-text-secondary); }
  .empty-state { display: flex; align-items: center; justify-content: center; flex: 1; color: var(--os-text-muted); font-size: var(--os-text-sm); }
</style>
