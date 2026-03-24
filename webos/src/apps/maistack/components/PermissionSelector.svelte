<script lang="ts">
  /**
   * PermissionSelector - cycling toggle button for Claude CLI permission mode.
   * Click cycles through bypass -> acceptEdits -> plan -> default -> bypass.
   * Svelte 5 runes only. Zero innerHTML usage.
   */
  import { PERMISSION_MODES, getNextMode, type PermissionModeId } from '../domain/permissions/PermissionMode';

  interface Props {
    mode: PermissionModeId;
    onModeChange: (mode: PermissionModeId) => void;
  }

  let { mode, onModeChange }: Props = $props();

  const currentMode = $derived(PERMISSION_MODES.find((m) => m.id === mode) ?? PERMISSION_MODES[0]);

  function handleCycle(): void {
    onModeChange(getNextMode(mode));
  }
</script>

<button
  class="perm-toggle"
  class:plan={mode === 'plan'}
  class:ask={mode === 'default'}
  onclick={handleCycle}
  title="click to cycle modes"
  aria-label="Permission mode: {currentMode.label}"
>
  {#if currentMode.icon === 'pause'}
    <svg class="perm-icon" viewBox="0 0 24 24" fill="currentColor" width="13" height="13" aria-hidden="true">
      <rect x="6" y="4" width="4" height="16"/>
      <rect x="14" y="4" width="4" height="16"/>
    </svg>
  {:else if currentMode.icon === 'shield'}
    <svg class="perm-icon" viewBox="0 0 24 24" fill="currentColor" width="13" height="13" aria-hidden="true">
      <path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3z"/>
    </svg>
  {:else}
    <svg class="perm-icon" viewBox="0 0 24 24" fill="currentColor" width="13" height="13" aria-hidden="true">
      <polygon points="5,3 19,12 5,21"/>
    </svg>
  {/if}
  <span class="perm-label">{currentMode.indicator}</span>
</button>

<style>
  .perm-toggle {
    display: flex;
    align-items: center;
    gap: 4px;
    background: var(--ms-surface, #1e1e1e);
    color: var(--ms-accent, #4a9eff);
    border: 1px solid var(--ms-border, #333);
    border-radius: 4px;
    padding: 2px 6px;
    font-size: 12px;
    cursor: pointer;
    line-height: 1.4;
  }

  .perm-toggle.plan {
    color: var(--ms-text-muted, #888);
  }

  .perm-toggle.ask {
    color: var(--ms-warning, #f0a500);
  }

  .perm-toggle:focus-visible {
    outline: 2px solid var(--ms-accent, #4a9eff);
    outline-offset: 1px;
  }

  .perm-icon {
    flex-shrink: 0;
  }

  .perm-label {
    white-space: nowrap;
  }
</style>
