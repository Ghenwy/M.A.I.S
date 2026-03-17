<script lang="ts">
  /**
   * PermissionSelector - dropdown to select Claude CLI permission mode.
   * Native <select> for built-in keyboard accessibility.
   * Zero innerHTML usage. Svelte 5 runes only.
   */
  import { PERMISSION_MODES, type PermissionModeId } from '../domain/permissions/PermissionMode';

  interface Props {
    mode: PermissionModeId;
    onModeChange: (mode: PermissionModeId) => void;
  }

  let { mode, onModeChange }: Props = $props();

  function handleChange(e: Event): void {
    const target = e.target as HTMLSelectElement;
    onModeChange(target.value as PermissionModeId);
  }
</script>

<div class="perm-selector" title="Claude CLI permission mode">
  <svg
    class="perm-icon"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    width="13"
    height="13"
    aria-hidden="true"
  >
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
  </svg>
  <select
    class="perm-select"
    value={mode}
    onchange={handleChange}
    aria-label="Permission mode"
  >
    {#each PERMISSION_MODES as pm (pm.id)}
      <option value={pm.id}>{pm.label}</option>
    {/each}
  </select>
</div>

<style>
  .perm-selector {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .perm-icon {
    flex-shrink: 0;
    color: var(--ms-text-muted, #888);
  }

  .perm-select {
    background: var(--ms-surface, #1e1e1e);
    color: var(--ms-text, #ccc);
    border: 1px solid var(--ms-border, #333);
    border-radius: 4px;
    padding: 2px 6px;
    font-size: 12px;
    cursor: pointer;
    line-height: 1.4;
  }

  .perm-select:focus-visible {
    outline: 2px solid var(--ms-accent, #4a9eff);
    outline-offset: 1px;
  }
</style>
