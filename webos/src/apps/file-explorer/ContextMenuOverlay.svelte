<script lang="ts">
  import type { FSEntry } from '../../vfs/types';

  interface Props {
    entry: FSEntry;
    x: number;
    y: number;
    isInQuickAccess: boolean;
    onClose: () => void;
    onOpen: () => void;
    onOpenWithEditor: () => void;
    onRename: () => void;
    onDelete: () => void;
    onCopyPath: () => void;
    onPin: () => void;
    onUnpin: () => void;
    onMount?: (el: HTMLDivElement) => void;
  }

  const {
    entry,
    x,
    y,
    isInQuickAccess,
    onClose,
    onOpen,
    onOpenWithEditor,
    onRename,
    onDelete,
    onCopyPath,
    onPin,
    onUnpin,
    onMount: onMountCallback,
  }: Props = $props();

  let menuEl = $state<HTMLDivElement | undefined>(undefined);

  $effect(() => {
    if (menuEl && onMountCallback) {
      onMountCallback(menuEl);
    }
  });
</script>

<div
  bind:this={menuEl}
  class="context-menu file-explorer-context-menu"
  style="top:{y}px; left:{x}px"
  onkeydown={(e) => e.key === 'Escape' && onClose()}
  role="menu"
  tabindex="-1"
  aria-label="Context menu for {entry.name}"
>
  <button class="context-item" role="menuitem" onclick={onOpen} aria-label="Open {entry.name}">Open</button>
  {#if entry.type !== 'directory'}
    <button class="context-item" role="menuitem" onclick={onOpenWithEditor} aria-label="Open {entry.name} with Editor">Open with Editor</button>
  {/if}
  <button class="context-item" role="menuitem" onclick={onRename} aria-label="Rename {entry.name}">Rename</button>
  <div class="context-separator"></div>
  <button class="context-item context-item-danger" role="menuitem" onclick={onDelete} aria-label="Delete {entry.name}">Delete</button>
  <div class="context-separator"></div>
  <button class="context-item" role="menuitem" onclick={onCopyPath} aria-label="Copy path of {entry.name}">Copy Path</button>
  {#if entry.type === 'directory'}
    <div class="context-separator"></div>
    {#if isInQuickAccess}
      <button class="context-item" role="menuitem" onclick={onUnpin} aria-label="Remove {entry.name} from Quick Access">Remove from Quick Access</button>
    {:else}
      <button class="context-item" role="menuitem" onclick={onPin} aria-label="Pin {entry.name} to Quick Access">Pin to Quick Access</button>
    {/if}
  {/if}
</div>

<style>
  .context-menu { position: absolute; z-index: var(--z-popover); min-width: 160px; background-color: var(--os-surface-raised); border: 1px solid var(--os-border-default); border-radius: var(--os-radius-md); box-shadow: 0 8px 24px rgba(0,0,0,0.35); padding: var(--os-space-1) 0; overflow: hidden; }
  .context-item { display: block; width: 100%; padding: var(--os-space-2) var(--os-space-4); background: transparent; border: none; color: var(--os-text-primary); font-size: var(--os-text-sm); text-align: left; cursor: pointer; transition: background-color var(--os-dur-fast); }
  .context-item:hover { background-color: var(--os-accent-subtle); }
  .context-item-danger { color: var(--os-error); }
  .context-item-danger:hover { background-color: var(--os-error-subtle); }
  .context-separator { height: 1px; background-color: var(--os-border-subtle); margin: var(--os-space-1) 0; }

  @media (prefers-reduced-motion: reduce) {
    .context-item { transition: none; }
  }
</style>
