<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import type { VirtualFileSystem, FSEntry } from '../../vfs/types';
  import type { EventBus } from '../../ipc/types';
  import Sidebar from './Sidebar.svelte';
  import FileList from './FileList.svelte';
  import FileGrid from './FileGrid.svelte';

  interface Props {
    vfs: VirtualFileSystem;
    bus: EventBus;
  }

  let { vfs, bus: _bus }: Props = $props();

  let currentPath: string = $state('/home');
  let entries: FSEntry[] = $state([]);
  let selectedEntries: Set<string> = $state(new Set());
  let viewMode: 'list' | 'grid' = $state('list');
  let isLoading: boolean = $state(false);
  let errorMessage: string = $state('');

  let unsubscribeVfsChange: (() => void) | null = null;

  async function loadDirectory(path: string) {
    isLoading = true;
    errorMessage = '';

    try {
      const result = await vfs.list(path);
      if (result.ok) {
        entries = (result.data || []).sort((a, b) => {
          if (a.type !== b.type) {
            return a.type === 'directory' ? -1 : 1;
          }
          return a.name.localeCompare(b.name);
        });
        currentPath = path;
        selectedEntries.clear();
      } else {
        errorMessage = result.error?.message || 'Failed to load directory';
      }
    } catch (err) {
      errorMessage = 'Error loading directory';
    }

    isLoading = false;
  }

  function handleNavigate(event: CustomEvent<string>) {
    loadDirectory(event.detail);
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
      await vfs.delete(path, true);
    }
    selectedEntries.clear();
    loadDirectory(currentPath);
  }

  function handleNewFolder() {
    const name = prompt('Folder name:');
    if (name && name.trim()) {
      const newPath = `${currentPath}/${name}`.replace(/\/+/g, '/');
      vfs.mkdir(newPath).then(() => {
        loadDirectory(currentPath);
      });
    }
  }

  function handleNewFile() {
    const name = prompt('File name:');
    if (name && name.trim()) {
      const newPath = `${currentPath}/${name}`.replace(/\/+/g, '/');
      vfs.write(newPath, '').then(() => {
        loadDirectory(currentPath);
      });
    }
  }

  function toggleViewMode() {
    viewMode = viewMode === 'list' ? 'grid' : 'list';
  }

  onMount(() => {
    loadDirectory(currentPath);

    // Subscribe to VFS changes
    unsubscribeVfsChange = vfs.on('vfs:change', () => {
      loadDirectory(currentPath);
    });
  });

  onDestroy(() => {
    if (unsubscribeVfsChange) {
      unsubscribeVfsChange();
    }
  });
</script>

<div class="file-explorer-container">
  <Sidebar
    currentPath={currentPath}
    on:navigate={handleNavigate}
  />

  <div class="main-content">
    <div class="toolbar">
      <input
        type="text"
        class="address-bar"
        value={currentPath}
        onkeydown={(e) => {
          if (e.key === 'Enter') {
            loadDirectory(e.currentTarget.value);
          }
        }}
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

    {#if errorMessage}
      <div class="error-message">{errorMessage}</div>
    {/if}

    {#if isLoading}
      <div class="loading">Loading...</div>
    {:else if viewMode === 'list'}
      <FileList
        {entries}
        selectedEntries={selectedEntries}
        on:navigate={handleNavigate}
        on:selectEntry={handleSelectEntry}
        on:selectAll={handleSelectAll}
      />
    {:else}
      <FileGrid
        {entries}
        selectedEntries={selectedEntries}
        on:navigate={handleNavigate}
        on:selectEntry={handleSelectEntry}
      />
    {/if}
  </div>
</div>

<style>
  .file-explorer-container {
    display: flex;
    height: 100%;
    background-color: var(--os-surface-base);
    color: var(--os-text-primary);
    font-family: var(--os-font-ui);
  }

  .main-content {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .toolbar {
    display: flex;
    align-items: center;
    gap: var(--os-space-3);
    padding: var(--os-space-3);
    border-bottom: 1px solid var(--os-border-subtle);
    background-color: var(--os-surface-raised);
  }

  .address-bar {
    flex: 1;
    padding: var(--os-space-2) var(--os-space-3);
    border: 1px solid var(--os-border-default);
    border-radius: var(--os-radius-sm);
    background-color: var(--os-surface-sunken);
    color: var(--os-text-primary);
    font-family: var(--os-font-mono);
    font-size: var(--os-text-sm);
  }

  .address-bar:focus {
    outline: none;
    border-color: var(--os-border-focus);
    box-shadow: 0 0 0 2px var(--os-halo-focus);
  }

  .toolbar-actions {
    display: flex;
    gap: var(--os-space-2);
  }

  .toolbar-btn {
    padding: var(--os-space-2) var(--os-space-3);
    border: 1px solid var(--os-border-default);
    border-radius: var(--os-radius-sm);
    background-color: var(--os-surface-soft);
    color: var(--os-text-primary);
    cursor: pointer;
    font-size: var(--os-text-sm);
    transition: background-color var(--os-dur-fast) var(--os-ease-default);
  }

  .toolbar-btn:hover:not(:disabled) {
    background-color: var(--os-accent-subtle);
  }

  .toolbar-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .error-message {
    padding: var(--os-space-4);
    background-color: var(--os-error-subtle);
    color: var(--os-error);
    border-radius: var(--os-radius-sm);
    margin: var(--os-space-3);
  }

  .loading {
    display: flex;
    align-items: center;
    justify-content: center;
    flex: 1;
    color: var(--os-text-secondary);
  }
</style>
