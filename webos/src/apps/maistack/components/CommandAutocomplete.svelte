<script lang="ts">
  import { onMount, onDestroy, tick } from 'svelte';
  import { constrainContextMenuPosition } from '../../../utils/contextMenuPosition';
  import { loadSlashCatalog, type SlashCatalogItem } from './slashCatalog';

  interface Props {
    query: string;
    anchorRect: {
      top: number;
      left: number;
      bottom: number;
      width: number;
    };
    onSelect: (command: string) => void;
    onClose: () => void;
  }

  const { query, anchorRect, onSelect, onClose }: Props = $props();

  let menuEl = $state<HTMLDivElement | null>(null);
  let items = $state<SlashCatalogItem[]>([]);
  let adjustedPos = $state({ top: 0, left: 0 });
  let filtered = $state<SlashCatalogItem[]>([]);
  let selectedIndex = $state(0);
  let loading = $state(true);
  let error = $state<string | null>(null);

  $effect(() => {
    const q = query.toLowerCase().trim();
    if (!q) {
      filtered = items;
    } else {
      filtered = items.filter((item) =>
        item.name.toLowerCase().includes(q) || item.description.toLowerCase().includes(q),
      );
    }
    selectedIndex = 0;
  });

  $effect(() => {
    selectedIndex = Math.max(0, Math.min(selectedIndex, Math.max(filtered.length - 1, 0)));
  });

  $effect(() => {
    void query;
    updatePosition();
  });

  async function loadItems() {
    loading = true;
    error = null;

    try {
      items = await loadSlashCatalog();
      filtered = items;
      await tick();
      updatePosition();
    } catch (err) {
      error = 'Failed to load skills and commands';
      console.error('CommandAutocomplete load error:', err);
    } finally {
      loading = false;
    }
  }

  function updatePosition(): void {
    void tick().then(() => {
      if (!menuEl) return;
      const rect = menuEl.getBoundingClientRect();
      const menuWidth = rect.width || menuEl.offsetWidth;
      const menuHeight = rect.height || menuEl.offsetHeight;
      const gap = 8;
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      let requestedX: number;
      let requestedY: number;

      const rightX = anchorRect.left + anchorRect.width + gap;
      if (rightX + menuWidth + gap <= vw) {
        // Preferred: RIGHT of textarea
        requestedX = rightX;
        requestedY = anchorRect.top;
      } else if (anchorRect.left - menuWidth - gap >= gap) {
        // Fallback 1: LEFT of textarea
        requestedX = anchorRect.left - menuWidth - gap;
        requestedY = anchorRect.top;
      } else if (anchorRect.top - menuHeight - gap >= gap) {
        // Fallback 2: ABOVE textarea
        requestedX = anchorRect.left;
        requestedY = anchorRect.top - menuHeight - gap;
      } else {
        // Fallback 3: BELOW textarea
        requestedX = anchorRect.left;
        requestedY = anchorRect.bottom + gap;
      }

      const adjusted = constrainContextMenuPosition(
        { x: requestedX, y: requestedY },
        { width: menuWidth, height: menuHeight },
        { width: vw, height: vh },
      );
      adjustedPos = { left: adjusted.x, top: adjusted.y };
    });
  }

  function selectCurrent(item: SlashCatalogItem): void {
    onSelect(`/${item.name}`);
  }

  function handleKeydown(e: KeyboardEvent): void {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      selectedIndex = (selectedIndex + 1) % filtered.length;
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      selectedIndex = (selectedIndex - 1 + filtered.length) % filtered.length;
    } else if ((e.key === 'Enter' || e.key === 'Tab') && filtered[selectedIndex]) {
      e.preventDefault();
      selectCurrent(filtered[selectedIndex]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  }

  function handleDocumentKeydown(e: KeyboardEvent): void {
    if (!filtered.length && e.key !== 'Escape') return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === 'Tab' || e.key === 'Escape') {
      handleKeydown(e);
    }
  }

  function handleDocumentPointerDown(e: MouseEvent): void {
    const target = e.target as HTMLElement | null;
    if (target?.closest('.autocomplete-dropdown, .input-bar-textarea')) return;
    onClose();
  }

  onMount(() => {
    void loadItems();
    document.addEventListener('keydown', handleDocumentKeydown, true);
    document.addEventListener('mousedown', handleDocumentPointerDown, true);
    window.addEventListener('resize', updatePosition);
  });

  onDestroy(() => {
    document.removeEventListener('keydown', handleDocumentKeydown, true);
    document.removeEventListener('mousedown', handleDocumentPointerDown, true);
    window.removeEventListener('resize', updatePosition);
  });
</script>

{#if loading}
  <div
    bind:this={menuEl}
    class="autocomplete-dropdown"
    style="top: {adjustedPos.top}px; left: {adjustedPos.left}px;"
  >
    <div class="autocomplete-loading">Loading commands...</div>
  </div>
{:else if error}
  <div
    bind:this={menuEl}
    class="autocomplete-dropdown"
    style="top: {adjustedPos.top}px; left: {adjustedPos.left}px;"
  >
    <div class="autocomplete-error">{error}</div>
  </div>
{:else if filtered.length > 0}
  <div
    bind:this={menuEl}
    class="autocomplete-dropdown"
    style="top: {adjustedPos.top}px; left: {adjustedPos.left}px;"
    role="listbox"
    aria-label="Slash commands"
  >
    {#each filtered as item, i (item.name)}
      <button
        class="autocomplete-item"
        class:selected={i === selectedIndex}
        onclick={() => selectCurrent(item)}
        type="button"
        role="option"
        aria-selected={i === selectedIndex}
        aria-label="{item.name} - {item.description}"
      >
        <span class="autocomplete-name">/{item.name}</span>
        <span class="autocomplete-type" class:is-native={item.type === 'native'}>{item.type}</span>
        <span class="autocomplete-desc">{item.description}</span>
      </button>
    {/each}
  </div>
{/if}

<style>
  .autocomplete-dropdown {
    position: fixed;
    z-index: var(--z-modal);
    min-width: 320px;
    max-width: 420px;
    max-height: min(380px, calc(100vh - 16px));
    overflow-y: auto;
    background: rgba(255, 255, 255, 0.06);
    border-radius: 16px;
    box-shadow: 0 4px 30px rgba(0, 0, 0, 0.1);
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
    border: 1px solid rgba(255, 255, 255, 0.88);
    padding: 6px;
  }

  .autocomplete-loading,
  .autocomplete-error {
    padding: 8px 12px;
    font-size: 11px;
    text-align: center;
  }

  .autocomplete-loading {
    color: #6b6578;
  }

  :global(.dark) .autocomplete-loading,
  :global([data-theme="dark"]) .autocomplete-loading {
    color: #a8a4b0;
  }

  .autocomplete-error {
    color: #d93636;
  }

  :global(.dark) .autocomplete-error,
  :global([data-theme="dark"]) .autocomplete-error {
    color: #ff6b6b;
  }

  .autocomplete-item {
    display: grid;
    grid-template-columns: 1fr auto;
    grid-template-rows: auto auto;
    gap: 2px 8px;
    width: 100%;
    padding: 6px 10px;
    border: none;
    background: transparent;
    border-radius: 6px;
    cursor: pointer;
    text-align: left;
    transition: background 120ms ease;
  }

  .autocomplete-item:hover {
    background: rgba(242, 101, 34, 0.10);
  }

  :global(.dark) .autocomplete-item:hover,
  :global([data-theme="dark"]) .autocomplete-item:hover {
    background: rgba(242, 101, 34, 0.18);
  }

  .autocomplete-item.selected{
    background: rgba(242, 101, 34, 0.14);
    outline: 2px solid #F26522;
    outline-offset: -2px;
  }

  :global(.dark) .autocomplete-item.selected,
  :global([data-theme="dark"]) .autocomplete-item.selected{
    background: rgba(242, 101, 34, 0.24);
    outline-color: #F26522;
  }

  .autocomplete-name{
    font-size: 11px;
    font-weight: 700;
    font-family: var(--ms-font-mono, 'SF Mono', Monaco, 'Cascadia Code', monospace);
    letter-spacing: -0.01em;
    /* Light mode */
    color: #2a2931;
  }

  :global(.dark) .autocomplete-name,
  :global([data-theme="dark"]) .autocomplete-name{
    color: #f0e6dc;
  }

  .autocomplete-type{
    font-size: 8px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    /* Light mode */
    color: var(--ms-accent-warm-deep, #c0440c);
    padding: 2px 6px;
    background: rgba(242, 101, 34, 0.14);
    border-radius: 3px;
    justify-self: end;
    align-self: start;
  }

  :global(.dark) .autocomplete-type,
  :global([data-theme="dark"]) .autocomplete-type{
    color: var(--ms-accent-warm-deep, #c0440c);
    background: rgba(242, 101, 34, 0.22);
  }

  /* Native badge: muted blue-gray — visually distinct from skill/command orange */
  .autocomplete-type.is-native{
    color: var(--ms-text-muted, #5a7080);
    background: var(--ms-surface-2, rgba(80, 110, 130, 0.12));
  }

  :global(.dark) .autocomplete-type.is-native,
  :global([data-theme="dark"]) .autocomplete-type.is-native{
    color: var(--ms-text-muted-dark, #8ab0c0);
    background: var(--ms-surface-2-dark, rgba(80, 150, 180, 0.18));
  }

  .autocomplete-desc{
    grid-column: 1 / -1;
    font-size: 9.5px;
    line-height: 1.4;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    /* Light mode */
    color: #5a5260;
  }

  :global(.dark) .autocomplete-desc,
  :global([data-theme="dark"]) .autocomplete-desc{
    color: #b8b0be;
  }

  .autocomplete-dropdown::-webkit-scrollbar {
    width: 6px;
  }

  .autocomplete-dropdown::-webkit-scrollbar-track {
    background: transparent;
  }

  .autocomplete-dropdown::-webkit-scrollbar-thumb{
    background: rgba(90, 72, 58, 0.22);
    border-radius: 3px;
  }

  :global(.dark) .autocomplete-dropdown::-webkit-scrollbar-thumb,
  :global([data-theme="dark"]) .autocomplete-dropdown::-webkit-scrollbar-thumb{
    background: rgba(255, 255, 255, 0.18);
  }
</style>
