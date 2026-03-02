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
    openFile: FSEntry;
    contextmenu: { x: number; y: number; entry: FSEntry };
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

  function handleContextMenu(e: MouseEvent, entry: FSEntry) {
    e.preventDefault();
    e.stopPropagation();
    dispatch('contextmenu', { x: e.clientX, y: e.clientY, entry });
  }

  function getFileIcon(entry: FSEntry): string {
    if (entry.type === 'directory') return '📁';
    const ext = entry.name.split('.').pop()?.toLowerCase() || '';
    const iconMap: Record<string, string> = {
      'txt': '📄',
      'md': '📝',
      'json': '⚙️',
      'ts': '📘',
      'js': '📙',
      'css': '🎨',
      'html': '🌐',
      'png': '🖼️',
      'jpg': '🖼️',
      'gif': '🖼️',
    };
    return iconMap[ext] || '📄';
  }

  function formatSize(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  }
</script>

<div class="file-grid">
  {#each entries as entry (entry.path)}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
      class="grid-item {selectedEntries.has(entry.path) ? 'selected' : ''}"
      onclick={() => handleClick(entry)}
      ondblclick={() => handleDoubleClick(entry)}
      onkeydown={(e) => { if (e.key === 'Enter') handleDoubleClick(entry); }}
      oncontextmenu={(e) => handleContextMenu(e, entry)}
      role="gridcell"
      tabindex="0"
    >
      <div class="item-icon">{getFileIcon(entry)}</div>
      <div class="item-name">{entry.name}</div>
      <div class="item-size">{entry.type === 'directory' ? '—' : formatSize(entry.size)}</div>
    </div>
  {/each}
</div>

<style>
  .file-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
    gap: var(--os-space-4);
    padding: var(--os-space-4);
    overflow-y: auto;
    flex: 1;
  }

  .grid-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: var(--os-space-3);
    border-radius: var(--os-radius-sm);
    background-color: var(--os-surface-soft);
    border: 1px solid var(--os-border-subtle);
    cursor: pointer;
    user-select: none;
    transition:
      background-color var(--os-dur-fast) var(--os-ease-default),
      border-color var(--os-dur-fast) var(--os-ease-default);
  }

  .grid-item:hover {
    background-color: var(--os-surface-raised);
    border-color: var(--os-border-default);
  }

  .grid-item.selected {
    background-color: var(--os-accent-subtle);
    border-color: var(--os-border-focus);
  }

  .item-icon {
    font-size: 2.5rem;
    margin-bottom: var(--os-space-2);
  }

  .item-name {
    font-size: var(--os-text-sm);
    font-weight: var(--os-weight-medium);
    text-align: center;
    word-break: break-word;
    color: var(--os-text-primary);
    max-height: 2.4em;
    overflow: hidden;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
  }

  .item-size {
    font-size: var(--os-text-xs);
    color: var(--os-text-muted);
    margin-top: var(--os-space-1);
  }
</style>
