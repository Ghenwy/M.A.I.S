<script lang="ts">
  import { onMount, onDestroy, tick } from 'svelte';
  import type { VirtualFileSystem, FSEntry } from '../../vfs/types';
  import type { EventBus } from '../../ipc/types';
  import Sidebar from './Sidebar.svelte';
  import FileList from './FileList.svelte';
  import FileGrid from './FileGrid.svelte';
  import { constrainContextMenuPosition } from '../../utils/contextMenuPosition';
  import { getAppForFile } from './fileAssociations';
  import { getUserDataDir } from '../../services/SettingsService';
  import {
    contextMenuOpen as cmOpen,
    contextMenuOpenWithEditor as cmOpenEditor,
    contextMenuRename as cmRename,
    contextMenuDelete as cmDelete,
    contextMenuCopyPath as cmCopyPath,
    contextMenuPin as cmPin,
    contextMenuUnpin as cmUnpin,
    type ContextMenuDeps,
  } from './ContextMenuActions';

  interface Props {
    vfs: VirtualFileSystem;
    bus: EventBus;
  }

  let { vfs, bus }: Props = $props();
  let containerEl: HTMLDivElement | null = $state(null);
  let contextMenuEl: HTMLDivElement | null = $state(null);
  let adjustedContextMenuPos = $state({ x: 0, y: 0 });

  let currentPath: string = $state('/home');
  let entries: FSEntry[] = $state([]);
  let selectedEntries: Set<string> = $state(new Set());
  let viewMode: 'list' | 'grid' = $state('list');
  let isLoading: boolean = $state(false);
  let errorMessage: string = $state('');
  let filterQuery: string = $state('');

  // Inline input state (replaces native prompt())
  let inlineInput: { active: boolean; label: string; value: string; callback: (val: string) => void } = $state({
    active: false, label: '', value: '', callback: () => {},
  });
  let inlineInputEl: HTMLInputElement | null = $state(null);

  $effect(() => {
    if (inlineInput.active && inlineInputEl) {
      inlineInputEl.focus();
    }
  });

  function showInlineInput(label: string, defaultValue: string, callback: (val: string) => void) {
    inlineInput = { active: true, label, value: defaultValue, callback };
  }

  function submitInlineInput() {
    const val = inlineInput.value.trim();
    if (val) inlineInput.callback(val);
    inlineInput = { active: false, label: '', value: '', callback: () => {} };
  }

  function cancelInlineInput() {
    inlineInput = { active: false, label: '', value: '', callback: () => {} };
  }

  function cmDeps(): ContextMenuDeps {
    return {
      vfs, bus, currentPath,
      loadDirectory: (p: string, h: boolean) => loadDirectory(p, h),
      openFile: (entry: FSEntry) => handleOpenFile({ detail: entry } as CustomEvent<FSEntry>),
      pinToQuickAccess, unpinFromQuickAccess,
      setError: (msg: string) => { errorMessage = msg; },
    };
  }

  // Navigation stacks for back/forward
  let historyStack: string[] = $state([]);
  let forwardStack: string[] = $state([]);

  // Context menu state
  interface ContextMenuState {
    visible: boolean;
    x: number;
    y: number;
    entry: FSEntry | null;
  }
  let contextMenu: ContextMenuState = $state({ visible: false, x: 0, y: 0, entry: null });

  // Quick Access — persisted to user-data/quick-access.json (server filesystem)
  let quickAccessPaths: string[] = $state([]);

  function qaFilePath(): string {
    return `${getUserDataDir()}/quick-access.json`;
  }

  async function loadQuickAccess() {
    const result = await vfs.readText(qaFilePath());
    if (result.ok && result.data) {
      try { quickAccessPaths = JSON.parse(result.data) as string[]; }
      catch { quickAccessPaths = []; }
    }
  }

  async function saveQuickAccess() {
    await vfs.write(qaFilePath(), JSON.stringify(quickAccessPaths, null, 2));
  }

  async function pinToQuickAccess(path: string) {
    if (!quickAccessPaths.includes(path)) {
      quickAccessPaths = [...quickAccessPaths, path];
      await saveQuickAccess();
    }
  }

  async function unpinFromQuickAccess(path: string) {
    quickAccessPaths = quickAccessPaths.filter(p => p !== path);
    await saveQuickAccess();
  }

  function handleUnpin(event: CustomEvent<string>) {
    unpinFromQuickAccess(event.detail);
  }

  let unsubscribeVfsChange: (() => void) | null = null;

  // Filtered entries derived from filterQuery
  let filteredEntries = $derived(
    filterQuery.trim()
      ? entries.filter(e => e.name.toLowerCase().includes(filterQuery.toLowerCase()))
      : entries
  );

  $effect(() => {
    const visible = contextMenu.visible && contextMenu.entry !== null;
    adjustedContextMenuPos = { x: contextMenu.x, y: contextMenu.y };
    void quickAccessPaths.length;

    if (!visible || !containerEl) return;

    void tick().then(() => {
      if (!containerEl || !contextMenuEl || !contextMenu.visible) return;
      const rect = contextMenuEl.getBoundingClientRect();
      adjustedContextMenuPos = constrainContextMenuPosition(
        { x: contextMenu.x, y: contextMenu.y },
        { width: rect.width || contextMenuEl.offsetWidth, height: rect.height || contextMenuEl.offsetHeight },
        { width: containerEl.clientWidth, height: containerEl.clientHeight },
      );
      contextMenuEl.focus();
    });
  });

  // Breadcrumb segments from currentPath
  let breadcrumbs = $derived(buildBreadcrumbs(currentPath));

  function buildBreadcrumbs(path: string): Array<{ label: string; path: string }> {
    const parts = path.split('/').filter(p => p.length > 0);
    const result: Array<{ label: string; path: string }> = [{ label: '/', path: '/' }];
    let accumulated = '';
    for (const part of parts) {
      accumulated += '/' + part;
      result.push({ label: part, path: accumulated });
    }
    return result;
  }

  async function loadDirectory(path: string, pushHistory = true) {
    isLoading = true;
    errorMessage = '';
    filterQuery = '';

    try {
      const result = await vfs.list(path);
      if (result.ok) {
        entries = (result.data || []).sort((a, b) => {
          if (a.type !== b.type) {
            return a.type === 'directory' ? -1 : 1;
          }
          return a.name.localeCompare(b.name);
        });

        if (pushHistory && path !== currentPath) {
          historyStack = [...historyStack, currentPath];
          forwardStack = [];
        }

        currentPath = path;
        selectedEntries.clear();
      } else {
        const code = result.error?.code || '';
        const msg = result.error?.message || 'Failed to load directory';
        if (code === 'PERMISSION_DENIED' || msg.includes('PERMISSION_DENIED')) {
          errorMessage = `Access denied: "${path}" is outside the allowed filesystem scope. Allowed roots: /home, /etc, /var, /tmp, /usr, /opt.`;
        } else {
          errorMessage = msg;
        }
      }
    } catch (err) {
      errorMessage = 'Error loading directory';
    }

    isLoading = false;
  }

  function handleNavigate(event: CustomEvent<string>) {
    loadDirectory(event.detail);
  }

  function handleOpenFile(event: CustomEvent<FSEntry>) {
    const entry = event.detail;
    const appId = getAppForFile(entry.name);
    if (!appId) return;
    bus.emit('app:launch', { appId, filePath: entry.path });
  }

  function handleBack() {
    if (historyStack.length === 0) return;
    const prev = historyStack[historyStack.length - 1];
    historyStack = historyStack.slice(0, -1);
    forwardStack = [currentPath, ...forwardStack];
    loadDirectory(prev, false);
  }

  function handleForward() {
    if (forwardStack.length === 0) return;
    const next = forwardStack[0];
    forwardStack = forwardStack.slice(1);
    historyStack = [...historyStack, currentPath];
    loadDirectory(next, false);
  }

  function handleSelectEntry(event: CustomEvent<string>) {
    const path = event.detail;
    if (selectedEntries.has(path)) {
      selectedEntries.delete(path);
    } else {
      selectedEntries.add(path);
    }
  }

  function handleSelectAll() {
    if (selectedEntries.size === entries.length) {
      selectedEntries.clear();
    } else {
      selectedEntries = new Set(entries.map(e => e.path));
    }
  }

  async function handleDelete() {
    for (const path of selectedEntries) {
      await vfs.delete(path, true).catch(() => { errorMessage = 'Failed to delete item'; });
    }
    selectedEntries.clear();
    loadDirectory(currentPath, false);
  }

  function handleNewFolder() {
    showInlineInput('Folder name:', '', (name) => {
      const newPath = `${currentPath}/${name}`.replace(/\/+/g, '/');
      vfs.mkdir(newPath)
        .then(() => loadDirectory(currentPath, false))
        .catch(() => { errorMessage = 'Failed to create folder'; });
    });
  }

  function handleNewFile() {
    showInlineInput('File name:', '', (name) => {
      const newPath = `${currentPath}/${name}`.replace(/\/+/g, '/');
      vfs.write(newPath, '')
        .then(() => loadDirectory(currentPath, false))
        .catch(() => { errorMessage = 'Failed to create file'; });
    });
  }

  function toggleViewMode() {
    viewMode = viewMode === 'list' ? 'grid' : 'list';
  }

  // Context menu — native event delegation on container.
  // position:fixed is broken here because os-window-open animation retains
  // transform:scale(1) translateY(0) via fill-mode:forwards, making .os-window
  // a containing block for fixed descendants (clips with overflow:hidden).
  // Use absolute coordinates relative to this container instead.
  function handleContainerContextMenu(e: MouseEvent) {
    const target = e.target as HTMLElement;
    const itemEl = target.closest('[data-entry-path]') as HTMLElement | null;
    if (!itemEl) return;
    e.preventDefault();
    const path = itemEl.dataset.entryPath;
    const entry = entries.find(en => en.path === path);
    if (!entry) return;
    const container = e.currentTarget as HTMLElement;
    const rect = container.getBoundingClientRect();
    contextMenu = { visible: true, x: e.clientX - rect.left, y: e.clientY - rect.top, entry };
  }

  function closeContextMenu() {
    contextMenu = { ...contextMenu, visible: false };
  }

  function handleContextMenuOpen() {
    if (!contextMenu.entry) return;
    const entry = contextMenu.entry;
    closeContextMenu();
    cmOpen(entry, cmDeps());
  }

  function handleContextMenuOpenWithEditor() {
    if (!contextMenu.entry) return;
    const entry = contextMenu.entry;
    closeContextMenu();
    cmOpenEditor(entry, cmDeps());
  }

  function handleContextMenuRename() {
    if (!contextMenu.entry) return;
    const entry = contextMenu.entry;
    closeContextMenu();
    showInlineInput('New name:', entry.name, (newName) => {
      cmRename(entry, newName, cmDeps());
    });
  }

  function handleContextMenuDelete() {
    if (!contextMenu.entry) return;
    const entry = contextMenu.entry;
    closeContextMenu();
    if (!confirm(`Delete "${entry.name}"?`)) return;
    cmDelete(entry, cmDeps());
  }

  function handleContextMenuCopyPath() {
    if (!contextMenu.entry) return;
    cmCopyPath(contextMenu.entry, bus);
    closeContextMenu();
  }

  function handleContextMenuPin() {
    if (!contextMenu.entry) return;
    cmPin(contextMenu.entry, cmDeps());
    closeContextMenu();
  }

  function handleContextMenuUnpin() {
    if (!contextMenu.entry) return;
    cmUnpin(contextMenu.entry, cmDeps());
    closeContextMenu();
  }

  function handleContainerKeydown(e: KeyboardEvent) {
    if (e.key === 'F2' && selectedEntries.size === 1) {
      e.preventDefault();
      const path = Array.from(selectedEntries)[0];
      const entry = entries.find(en => en.path === path);
      if (entry) {
        showInlineInput('New name:', entry.name, (newName) => {
          cmRename(entry, newName, cmDeps());
        });
      }
    }
    if (e.key === 'Delete' && selectedEntries.size > 0) {
      e.preventDefault();
      if (confirm(`Delete ${selectedEntries.size} item(s)?`)) handleDelete();
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'c' && selectedEntries.size === 1) {
      e.preventDefault();
      const entry = entries.find(en => en.path === Array.from(selectedEntries)[0]);
      if (entry) cmCopyPath(entry, bus);
    }
    if (e.altKey && e.key === 'ArrowLeft') { e.preventDefault(); handleBack(); }
    if (e.altKey && e.key === 'ArrowRight') { e.preventDefault(); handleForward(); }
  }

  function handleGlobalPointerDown(e: MouseEvent) {
    if (!contextMenu.visible) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('.file-explorer-context-menu')) return;
    closeContextMenu();
  }

  onMount(() => {
    loadDirectory(currentPath, false);
    loadQuickAccess();

    unsubscribeVfsChange = vfs.on('vfs:change', () => {
      loadDirectory(currentPath, false);
    });

    document.addEventListener('mousedown', handleGlobalPointerDown, true);
  });

  onDestroy(() => {
    if (unsubscribeVfsChange) {
      unsubscribeVfsChange();
    }
    document.removeEventListener('mousedown', handleGlobalPointerDown, true);
  });
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div
  bind:this={containerEl}
  class="file-explorer-container"
  onkeydown={handleContainerKeydown}
  oncontextmenu={handleContainerContextMenu}
  role="application"
  aria-label="File Explorer"
  tabindex="-1"
>
  <Sidebar
    currentPath={currentPath}
    quickAccessPaths={quickAccessPaths}
    on:navigate={handleNavigate}
    on:unpin={handleUnpin}
  />

  <div class="main-content">
    <!-- Navigation toolbar -->
    <div class="toolbar">
      <div class="nav-buttons">
        <button
          class="nav-btn"
          onclick={handleBack}
          disabled={historyStack.length === 0}
          title="Back (Alt+Left)"
          aria-label="Navigate back"
        >
          &lt;
        </button>
        <button
          class="nav-btn"
          onclick={handleForward}
          disabled={forwardStack.length === 0}
          title="Forward (Alt+Right)"
          aria-label="Navigate forward"
        >
          &gt;
        </button>
      </div>

      <!-- Breadcrumb -->
      <nav class="breadcrumb" aria-label="Current path">
        {#each breadcrumbs as crumb, i}
          {#if i > 0}<span class="breadcrumb-sep">/</span>{/if}
          <button
            class="breadcrumb-segment"
            class:active={crumb.path === currentPath}
            onclick={() => loadDirectory(crumb.path)}
          >
            {crumb.label}
          </button>
        {/each}
      </nav>

      <div class="toolbar-right">
        <!-- Filter / search -->
        <input
          type="search"
          class="filter-input"
          bind:value={filterQuery}
          placeholder="Filter..."
          aria-label="Filter files"
        />

        <div class="toolbar-actions">
          <button
            class="toolbar-btn"
            title="New Folder"
            onclick={handleNewFolder}
          >
            + Folder
          </button>
          <button
            class="toolbar-btn"
            title="New File"
            onclick={handleNewFile}
          >
            + File
          </button>
          <button
            class="toolbar-btn"
            title="Delete"
            disabled={selectedEntries.size === 0}
            onclick={handleDelete}
          >
            Delete
          </button>
          <button
            class="toolbar-btn"
            title="Toggle View"
            onclick={toggleViewMode}
          >
            {viewMode === 'list' ? 'Grid' : 'List'}
          </button>
        </div>
      </div>
    </div>

    {#if inlineInput.active}
      <div class="inline-input-bar">
        <label class="inline-label" for="inline-input-field">{inlineInput.label}</label>
        <input
          id="inline-input-field"
          class="inline-input"
          type="text"
          bind:value={inlineInput.value}
          bind:this={inlineInputEl}
          onkeydown={(e) => { if (e.key === 'Enter') submitInlineInput(); if (e.key === 'Escape') cancelInlineInput(); }}
        />
        <button class="toolbar-btn" onclick={submitInlineInput} aria-label="Confirm rename">OK</button>
        <button class="toolbar-btn" onclick={cancelInlineInput} aria-label="Cancel rename">Cancel</button>
      </div>
    {/if}

    {#if errorMessage}
      <div class="error-message">{errorMessage}</div>
    {/if}

    {#if isLoading}
      <div class="loading">Loading...</div>
    {:else if filteredEntries.length === 0 && !errorMessage}
      <div class="empty-state">This folder is empty</div>
    {:else if viewMode === 'list'}
      <FileList
        entries={filteredEntries}
        selectedEntries={selectedEntries}
        on:navigate={handleNavigate}
        on:selectEntry={handleSelectEntry}
        on:selectAll={handleSelectAll}
        on:openFile={handleOpenFile}
      />
    {:else}
      <FileGrid
        entries={filteredEntries}
        selectedEntries={selectedEntries}
        on:navigate={handleNavigate}
        on:selectEntry={handleSelectEntry}
        on:openFile={handleOpenFile}
      />
    {/if}
  </div>

  <!-- Context menu -->
  {#if contextMenu.visible && contextMenu.entry}
    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
    <div
      bind:this={contextMenuEl}
      class="context-menu file-explorer-context-menu"
      style="top:{adjustedContextMenuPos.y}px; left:{adjustedContextMenuPos.x}px"
      onkeydown={(e) => e.key === 'Escape' && closeContextMenu()}
      role="menu"
      tabindex="-1"
    >
      <button class="context-item" role="menuitem" onclick={handleContextMenuOpen} aria-label="Open {contextMenu.entry?.name || 'item'}">Open</button>
      {#if contextMenu.entry && contextMenu.entry.type !== 'directory'}
        <button class="context-item" role="menuitem" onclick={handleContextMenuOpenWithEditor} aria-label="Open {contextMenu.entry.name} with Editor">Open with Editor</button>
      {/if}
      <button class="context-item" role="menuitem" onclick={handleContextMenuRename} aria-label="Rename {contextMenu.entry?.name || 'item'}">Rename</button>
      <div class="context-separator"></div>
      <button class="context-item context-item-danger" role="menuitem" onclick={handleContextMenuDelete} aria-label="Delete {contextMenu.entry?.name || 'item'}">Delete</button>
      <div class="context-separator"></div>
      <button class="context-item" role="menuitem" onclick={handleContextMenuCopyPath} aria-label="Copy path of {contextMenu.entry?.name || 'item'}">Copy Path</button>
      {#if contextMenu.entry.type === 'directory'}
        <div class="context-separator"></div>
        {#if quickAccessPaths.includes(contextMenu.entry.path)}
          <button class="context-item" role="menuitem" onclick={handleContextMenuUnpin} aria-label="Remove {contextMenu.entry.name} from Quick Access">Remove from Quick Access</button>
        {:else}
          <button class="context-item" role="menuitem" onclick={handleContextMenuPin} aria-label="Pin {contextMenu.entry.name} to Quick Access">Pin to Quick Access</button>
        {/if}
      {/if}
    </div>
  {/if}
</div>

<style>
  .file-explorer-container { display: flex; height: 100%; background-color: var(--os-surface-base); color: var(--os-text-primary); font-family: var(--os-font-ui); position: relative; outline: none; }
  .main-content { flex: 1; display: flex; flex-direction: column; overflow: hidden; }
  .toolbar { display: flex; align-items: center; gap: var(--os-space-2); padding: var(--os-space-2) var(--os-space-3); border-bottom: 1px solid var(--os-border-subtle); background-color: var(--os-surface-raised); flex-shrink: 0; flex-wrap: wrap; }
  .nav-buttons { display: flex; gap: var(--os-space-1); flex-shrink: 0; }
  .nav-btn { width: 28px; height: 28px; border: 1px solid var(--os-border-default); border-radius: var(--os-radius-sm); background-color: var(--os-surface-soft); color: var(--os-text-primary); cursor: pointer; font-size: var(--os-text-md); font-weight: var(--os-weight-bold); display: flex; align-items: center; justify-content: center; transition: background-color var(--os-dur-fast) var(--os-ease-default); }
  .nav-btn:hover:not(:disabled) { background-color: var(--os-accent-subtle); }
  .nav-btn:disabled { opacity: 0.4; cursor: not-allowed; }
  .breadcrumb { display: flex; align-items: center; gap: 0; flex: 1; min-width: 0; overflow: hidden; }
  .breadcrumb-sep { color: var(--os-text-secondary); margin: 0 2px; font-size: var(--os-text-sm); }
  .breadcrumb-segment { padding: 2px var(--os-space-2); background: transparent; border: none; border-radius: var(--os-radius-sm); color: var(--os-text-secondary); font-size: var(--os-text-sm); cursor: pointer; white-space: nowrap; transition: background-color var(--os-dur-fast), color var(--os-dur-fast); }
  .breadcrumb-segment:hover { background-color: var(--os-accent-subtle); color: var(--os-accent); }
  .breadcrumb-segment.active { color: var(--os-text-primary); font-weight: var(--os-weight-semibold); }
  .toolbar-right { display: flex; align-items: center; gap: var(--os-space-2); flex-shrink: 0; }
  .filter-input { width: 140px; padding: var(--os-space-1) var(--os-space-2); border: 1px solid var(--os-border-default); border-radius: var(--os-radius-sm); background-color: var(--os-surface-sunken); color: var(--os-text-primary); font-family: var(--os-font-ui); font-size: var(--os-text-sm); }
  .filter-input:focus { outline: none; border-color: var(--os-border-focus); box-shadow: 0 0 0 2px var(--os-halo-focus); }
  .toolbar-actions { display: flex; gap: var(--os-space-2); }
  .toolbar-btn { padding: var(--os-space-2) var(--os-space-3); border: 1px solid var(--os-border-default); border-radius: var(--os-radius-sm); background-color: var(--os-surface-soft); color: var(--os-text-primary); cursor: pointer; font-size: var(--os-text-sm); transition: background-color var(--os-dur-fast); }
  .toolbar-btn:hover:not(:disabled) { background-color: var(--os-accent-subtle); }
  .toolbar-btn:disabled { opacity: 0.5; cursor: not-allowed; }
  .error-message { padding: var(--os-space-4); background-color: var(--os-error-subtle); color: var(--os-error); border-radius: var(--os-radius-sm); margin: var(--os-space-3); }
  .loading { display: flex; align-items: center; justify-content: center; flex: 1; color: var(--os-text-secondary); }
  .empty-state { display: flex; align-items: center; justify-content: center; flex: 1; color: var(--os-text-muted); font-size: var(--os-text-sm); }
  .inline-input-bar { display: flex; align-items: center; gap: var(--os-space-2); padding: var(--os-space-2) var(--os-space-3); border-bottom: 1px solid var(--os-border-subtle); background-color: var(--os-surface-raised); }
  .inline-label { font-size: var(--os-text-sm); color: var(--os-text-secondary); white-space: nowrap; }
  .inline-input { flex: 1; padding: var(--os-space-1) var(--os-space-2); border: 1px solid var(--os-border-focus); border-radius: var(--os-radius-sm); background-color: var(--os-surface-sunken); color: var(--os-text-primary); font-family: var(--os-font-ui); font-size: var(--os-text-sm); outline: none; }
  .context-menu { position: absolute; z-index: var(--z-popover); min-width: 160px; background-color: var(--os-surface-raised); border: 1px solid var(--os-border-default); border-radius: var(--os-radius-md); box-shadow: 0 8px 24px rgba(0,0,0,0.35); padding: var(--os-space-1) 0; overflow: hidden; }
  .context-item { display: block; width: 100%; padding: var(--os-space-2) var(--os-space-4); background: transparent; border: none; color: var(--os-text-primary); font-size: var(--os-text-sm); text-align: left; cursor: pointer; transition: background-color var(--os-dur-fast); }
  .context-item:hover { background-color: var(--os-accent-subtle); }
  .context-item-danger { color: var(--os-error); }
  .context-item-danger:hover { background-color: var(--os-error-subtle); }
  .context-separator { height: 1px; background-color: var(--os-border-subtle); margin: var(--os-space-1) 0; }

  @media (prefers-reduced-motion: reduce) {
    .nav-btn, .breadcrumb-segment, .toolbar-btn, .context-item { transition: none; }
  }
</style>
