<script lang="ts">
  import type { FSEntry } from '../../vfs/types';
  import { createEventDispatcher } from 'svelte';

  interface Props {
    entries: FSEntry[];
    selectedEntries: Set<string>;
  }

  let { entries, selectedEntries }: Props = $props();
  const dispatch = createEventDispatcher<{
    navigate: string;
    selectEntry: string;
    selectAll: void;
    openFile: FSEntry;
  }>();

  function handleDoubleClick(entry: FSEntry) {
    if (entry.type === 'directory') {
      dispatch('navigate', entry.path);
    } else {
      dispatch('openFile', entry);
    }
  }

  function handleClick(entry: FSEntry) {
    dispatch('selectEntry', entry.path);
  }

  function handleSelectAllClick() {
    dispatch('selectAll');
  }

  function handleKeydown(e: KeyboardEvent, entry: FSEntry) {
    if (e.key === 'Enter') {
      handleDoubleClick(entry);
    }
  }

  function getFileIcon(entry: FSEntry): string {
    if (entry.type === 'directory') return '[D]';
    const ext = entry.name.split('.').pop()?.toLowerCase() || '';
    const iconMap: Record<string, string> = {
      'txt': '[T]',
      'md':  '[M]',
      'json': '[J]',
      'ts':  '[S]',
      'js':  '[S]',
      'css': '[C]',
      'html': '[H]',
      'png': '[I]',
      'jpg': '[I]',
      'gif': '[I]',
    };
    return iconMap[ext] || '[F]';
  }

  function formatSize(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  }

  function formatDate(timestamp: number): string {
    return new Date(timestamp).toLocaleDateString();
  }
</script>

<div class="file-list-container">
  <div class="list-header">
    <div class="col-select">
      <input
        type="checkbox"
        onchange={handleSelectAllClick}
        checked={entries.length > 0 && selectedEntries.size === entries.length}
        aria-label="Select all"
      />
    </div>
    <div class="col-icon"></div>
    <div class="col-name">Name</div>
    <div class="col-type">Type</div>
    <div class="col-size">Size</div>
    <div class="col-date">Modified</div>
  </div>

  <div class="list-items">
    {#each entries as entry (entry.path)}
      <div
        class="list-item"
        class:selected={selectedEntries.has(entry.path)}
        data-entry-path={entry.path}
        onclick={() => handleClick(entry)}
        ondblclick={() => handleDoubleClick(entry)}
        onkeydown={(e) => handleKeydown(e, entry)}
        role="row"
        tabindex="0"
        aria-label="{entry.name} {entry.type === 'directory' ? 'folder' : 'file'}"
        aria-selected={selectedEntries.has(entry.path)}
      >
        <div class="col-select">
          <input
            type="checkbox"
            checked={selectedEntries.has(entry.path)}
            onclick={(e) => e.stopPropagation()}
            onchange={() => handleClick(entry)}
            aria-label="Select {entry.name}"
          />
        </div>
        <div class="col-icon file-icon">{getFileIcon(entry)}</div>
        <div class="col-name">{entry.name}</div>
        <div class="col-type">{entry.type}</div>
        <div class="col-size">{entry.type === 'directory' ? '—' : formatSize(entry.size)}</div>
        <div class="col-date">{formatDate(entry.mtime)}</div>
      </div>
    {/each}
  </div>
</div>

<style>
  .file-list-container {
    display: flex;
    flex-direction: column;
    flex: 1;
    overflow: hidden;
    font-family: var(--os-font-ui);
  }

  .list-header {
    display: grid;
    grid-template-columns: 40px 40px 2fr 1fr 1fr 1fr;
    gap: var(--os-space-2);
    padding: var(--os-space-3);
    background-color: var(--os-surface-soft);
    border-bottom: 1px solid var(--os-border-default);
    font-weight: var(--os-weight-semibold);
    font-size: var(--os-text-sm);
    color: var(--os-text-secondary);
  }

  .list-items {
    flex: 1;
    overflow-y: auto;
  }

  .list-item {
    display: grid;
    grid-template-columns: 40px 40px 2fr 1fr 1fr 1fr;
    gap: var(--os-space-2);
    align-items: center;
    padding: var(--os-space-3);
    border-bottom: 1px solid var(--os-border-subtle);
    cursor: pointer;
    user-select: none;
    transition: background-color var(--os-dur-fast) var(--os-ease-default);
  }

  .list-item:hover {
    background-color: var(--os-wash-accent);
  }

  .list-item.selected {
    background-color: var(--os-accent-subtle);
  }

  .col-select {
    display: flex;
    align-items: center;
  }

  .col-select input {
    cursor: pointer;
  }

  .col-icon {
    font-size: var(--os-text-sm);
    text-align: center;
    font-family: var(--os-font-mono);
    color: var(--os-text-secondary);
  }

  .col-name {
    font-weight: var(--os-weight-medium);
    color: var(--os-text-primary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .col-type {
    color: var(--os-text-secondary);
    font-size: var(--os-text-sm);
    text-transform: capitalize;
  }

  .col-size {
    color: var(--os-text-secondary);
    font-size: var(--os-text-sm);
    text-align: right;
  }

  .col-date {
    color: var(--os-text-secondary);
    font-size: var(--os-text-sm);
    text-align: right;
  }

  @media (prefers-reduced-motion: reduce) {
    .list-item { transition: none; }
  }
</style>
