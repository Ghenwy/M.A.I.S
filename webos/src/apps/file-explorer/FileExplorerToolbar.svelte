<script lang="ts">
  import type { InlineInputState } from './fileExplorerState.svelte';

  interface Props {
    historyStack: string[];
    forwardStack: string[];
    breadcrumbs: Array<{ label: string; path: string }>;
    currentPath: string;
    filterQuery: string;
    selectedEntriesSize: number;
    viewMode: 'list' | 'grid';
    inlineInput: InlineInputState;
    onBack: () => void;
    onForward: () => void;
    onNavigate: (path: string) => void;
    onFilterChange: (query: string) => void;
    onNewFolder: () => void;
    onNewFile: () => void;
    onDelete: () => void;
    onToggleView: () => void;
    onSubmitInlineInput: () => void;
    onCancelInlineInput: () => void;
    onInlineInputChange: (value: string) => void;
    onInlineInputMount: (el: HTMLInputElement | null) => void;
  }

  let {
    historyStack,
    forwardStack,
    breadcrumbs,
    currentPath,
    filterQuery,
    selectedEntriesSize,
    viewMode,
    inlineInput,
    onBack,
    onForward,
    onNavigate,
    onFilterChange,
    onNewFolder,
    onNewFile,
    onDelete,
    onToggleView,
    onSubmitInlineInput,
    onCancelInlineInput,
    onInlineInputChange,
    onInlineInputMount,
  }: Props = $props();

  let inlineInputEl: HTMLInputElement | null = $state(null);

  $effect(() => {
    onInlineInputMount(inlineInputEl);
  });
</script>

<div class="toolbar">
  <div class="nav-buttons">
    <button
      class="nav-btn"
      onclick={onBack}
      disabled={historyStack.length === 0}
      title="Back (Alt+Left)"
      aria-label="Navigate back"
    >
      &lt;
    </button>
    <button
      class="nav-btn"
      onclick={onForward}
      disabled={forwardStack.length === 0}
      title="Forward (Alt+Right)"
      aria-label="Navigate forward"
    >
      &gt;
    </button>
  </div>

  <nav class="breadcrumb" aria-label="Current path">
    {#each breadcrumbs as crumb, i}
      {#if i > 0}<span class="breadcrumb-sep">/</span>{/if}
      <button
        class="breadcrumb-segment"
        class:active={crumb.path === currentPath}
        onclick={() => onNavigate(crumb.path)}
      >
        {crumb.label}
      </button>
    {/each}
  </nav>

  <div class="toolbar-right">
    <input
      type="search"
      class="filter-input"
      value={filterQuery}
      oninput={(e) => onFilterChange((e.target as HTMLInputElement).value)}
      placeholder="Filter..."
      aria-label="Filter files"
    />

    <div class="toolbar-actions">
      <button class="toolbar-btn" title="New Folder" onclick={onNewFolder}>+ Folder</button>
      <button class="toolbar-btn" title="New File" onclick={onNewFile}>+ File</button>
      <button
        class="toolbar-btn"
        title="Delete"
        disabled={selectedEntriesSize === 0}
        onclick={onDelete}
      >
        Delete
      </button>
      <button class="toolbar-btn" title="Toggle View" onclick={onToggleView}>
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
      value={inlineInput.value}
      bind:this={inlineInputEl}
      oninput={(e) => onInlineInputChange((e.target as HTMLInputElement).value)}
      onkeydown={(e) => {
        if (e.key === 'Enter') onSubmitInlineInput();
        if (e.key === 'Escape') onCancelInlineInput();
      }}
    />
    <button class="toolbar-btn" onclick={onSubmitInlineInput} aria-label="Confirm">OK</button>
    <button class="toolbar-btn" onclick={onCancelInlineInput} aria-label="Cancel">Cancel</button>
  </div>
{/if}

<style>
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
  .inline-input-bar { display: flex; align-items: center; gap: var(--os-space-2); padding: var(--os-space-2) var(--os-space-3); border-bottom: 1px solid var(--os-border-subtle); background-color: var(--os-surface-raised); }
  .inline-label { font-size: var(--os-text-sm); color: var(--os-text-secondary); white-space: nowrap; }
  .inline-input { flex: 1; padding: var(--os-space-1) var(--os-space-2); border: 1px solid var(--os-border-focus); border-radius: var(--os-radius-sm); background-color: var(--os-surface-sunken); color: var(--os-text-primary); font-family: var(--os-font-ui); font-size: var(--os-text-sm); outline: none; }
  @media (prefers-reduced-motion: reduce) {
    .nav-btn, .breadcrumb-segment, .toolbar-btn { transition: none; }
  }
</style>
