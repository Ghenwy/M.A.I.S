<script lang="ts">
  import { onMount, onDestroy, tick } from 'svelte';
  import { constrainContextMenuPosition } from '../../../utils/contextMenuPosition';

  type TargetType = 'file' | 'folder' | 'empty';
  type MenuAction =
    | 'open' | 'open-terminal'
    | 'copy-path' | 'copy-relative-path'
    | 'rename' | 'copy' | 'cut' | 'paste' | 'delete'
    | 'new-file' | 'new-folder'
    | 'expand-collapse' | 'refresh';

  interface Props {
    visible: boolean;
    x: number;
    y: number;
    targetType: TargetType;
    hasClipboard: boolean;
    onAction: (action: MenuAction) => void;
    onClose: () => void;
  }

  const { visible, x, y, targetType, hasClipboard, onAction, onClose }: Props = $props();
  let menuEl = $state<HTMLDivElement | null>(null);
  let adjustedPos = $state({ x: 0, y: 0 });

  interface MenuItem {
    label: string;
    action: MenuAction;
    danger?: boolean;
    separator?: false;
  }

  interface Separator {
    separator: true;
  }

  type Entry = MenuItem | Separator;

  const fileItems: Entry[] = [
    { label: 'Open', action: 'open' },
    { label: 'Open in Terminal', action: 'open-terminal' },
    { separator: true },
    { label: 'Copy Path', action: 'copy-path' },
    { label: 'Copy Relative Path', action: 'copy-relative-path' },
    { separator: true },
    { label: 'Rename', action: 'rename' },
    { label: 'Copy', action: 'copy' },
    { label: 'Cut', action: 'cut' },
    { separator: true },
    { label: 'Delete', action: 'delete', danger: true },
  ];

  const folderItems: Entry[] = [
    { label: 'Expand / Collapse', action: 'expand-collapse' },
    { label: 'New File', action: 'new-file' },
    { label: 'New Folder', action: 'new-folder' },
    { separator: true },
    { label: 'Copy Path', action: 'copy-path' },
    { label: 'Copy Relative Path', action: 'copy-relative-path' },
    { separator: true },
    { label: 'Rename', action: 'rename' },
    { label: 'Copy', action: 'copy' },
    { label: 'Cut', action: 'cut' },
    { label: 'Paste', action: 'paste' },
    { separator: true },
    { label: 'Delete', action: 'delete', danger: true },
  ];

  const emptyItems: Entry[] = [
    { label: 'New File', action: 'new-file' },
    { label: 'New Folder', action: 'new-folder' },
    { label: 'Paste', action: 'paste' },
    { separator: true },
    { label: 'Refresh', action: 'refresh' },
  ];

  const items = $derived(
    (targetType === 'file' ? fileItems : targetType === 'folder' ? folderItems : emptyItems)
      .filter((entry) => {
        if ('separator' in entry && entry.separator) return true;
        if ((entry as MenuItem).action === 'paste' && !hasClipboard) return false;
        return true;
      })
  );

  function updatePosition(): void {
    adjustedPos = { x, y };

    if (!visible) return;

    void tick().then(() => {
      if (!menuEl || !visible) return;
      const rect = menuEl.getBoundingClientRect();
      adjustedPos = constrainContextMenuPosition(
        { x, y },
        { width: rect.width || menuEl.offsetWidth, height: rect.height || menuEl.offsetHeight },
        { width: window.innerWidth, height: window.innerHeight },
      );
    });
  }

  function handleKeydown(e: KeyboardEvent): void {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  }

  function handleClickOutside(e: MouseEvent): void {
    const target = e.target as HTMLElement;
    if (!target.closest('.ftcm')) {
      onClose();
    }
  }

  $effect(() => {
    void targetType;
    void hasClipboard;
    updatePosition();
  });

  onMount(() => {
    document.addEventListener('mousedown', handleClickOutside, true);
    document.addEventListener('keydown', handleKeydown, true);
    window.addEventListener('resize', updatePosition);
  });

  onDestroy(() => {
    document.removeEventListener('mousedown', handleClickOutside, true);
    document.removeEventListener('keydown', handleKeydown, true);
    window.removeEventListener('resize', updatePosition);
  });
</script>

{#if visible}
  <div
    bind:this={menuEl}
    class="ftcm"
    style="left: {adjustedPos.x}px; top: {adjustedPos.y}px"
    role="menu"
    aria-label="File actions"
  >
    {#each items as entry}
      {#if 'separator' in entry && entry.separator}
        <div class="ftcm-sep" role="separator"></div>
      {:else}
        <button
          class="ftcm-item"
          class:ftcm-item--danger={'danger' in entry && entry.danger}
          role="menuitem"
          onclick={() => { onAction((entry as MenuItem).action); onClose(); }}
        >
          {(entry as MenuItem).label}
        </button>
      {/if}
    {/each}
  </div>
{/if}

<style>
  .ftcm {
    position: fixed;
    z-index: var(--z-debug);
    min-width: 170px;
    background: var(--ms-surface, #fff);
    border: 1px solid var(--ms-border, #E4E4E7);
    border-radius: 8px;
    box-shadow: 0 4px 16px rgba(0,0,0,0.12), 0 1px 4px rgba(0,0,0,0.08);
    padding: 4px 0;
    font-size: 12px;
  }

  .ftcm-item {
    display: block;
    width: 100%;
    padding: 6px 14px;
    text-align: left;
    background: transparent;
    border: none;
    cursor: pointer;
    color: var(--ms-text, #18181B);
    border-radius: 0;
    transition: background 0.1s;
    font-size: 12px;
    line-height: 1.4;
  }

  .ftcm-item:hover {
    background: var(--ms-surface-hover, #F0F0F1);
  }

  .ftcm-item:focus-visible {
    outline: 2px solid var(--ms-orange, #F26522);
    outline-offset: -2px;
  }

  .ftcm-item--danger {
    color: var(--os-error, #ef4444);
  }

  .ftcm-item--danger:hover {
    background: color-mix(in srgb, var(--os-error, #ef4444) 8%, transparent);
  }

  .ftcm-sep {
    height: 1px;
    margin: 3px 8px;
    background: var(--ms-border, #E4E4E7);
  }
</style>
