<script lang="ts">
  /**
   * MaiStackHeader - Toolbar with session actions, provider config, theme toggle,
   * syntax theme selector, and permission mode selector.
   * Extracted from MaiStack.svelte to reduce root component LOC.
   */

  import { SYNTAX_THEME_IDS, SYNTAX_THEMES } from '../domain/themes/SyntaxThemes';
  import type { SyntaxThemeId } from '../domain/themes/SyntaxThemes';
  import type { PermissionModeId } from '../domain/permissions/PermissionMode';
  import PermissionSelector from './PermissionSelector.svelte';

  interface ToolbarProps {
    runPanelVisible: boolean;
    runProcessCount: number;
    activeProviderLabel: string;
    theme: 'light' | 'dark';
    syntaxTheme: SyntaxThemeId;
    permissionMode: PermissionModeId;
    onOpenSessions: () => void;
    onOpenGit: () => void;
    onOpenProviderSettings: () => void;
    onThemeToggle: () => void;
    onToggleRunPanel: () => void;
    onSyntaxThemeChange: (id: SyntaxThemeId) => void;
    onPermissionModeChange: (mode: PermissionModeId) => void;
  }

  let {
    runPanelVisible,
    runProcessCount,
    activeProviderLabel,
    theme,
    syntaxTheme,
    permissionMode,
    onOpenSessions,
    onOpenGit,
    onOpenProviderSettings,
    onThemeToggle,
    onToggleRunPanel,
    onSyntaxThemeChange,
    onPermissionModeChange,
  }: ToolbarProps = $props();

  function handleSyntaxThemeChange(event: Event): void {
    const select = event.target as HTMLSelectElement;
    onSyntaxThemeChange(select.value as SyntaxThemeId);
  }
</script>

<div class="maistack-toolbar">
  <button
    class="maistack-toolbar-btn"
    onclick={onOpenSessions}
    aria-label="Browse all sessions"
    title="Browse sessions"
  >
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
    </svg>
    Sessions
  </button>

  <button
    class="maistack-toolbar-btn"
    onclick={onOpenGit}
    aria-label="Open Git window"
    title="Open Git"
  >
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true">
      <circle cx="18" cy="18" r="3"/>
      <circle cx="6" cy="6" r="3"/>
      <path d="M13 6h3a2 2 0 0 1 2 2v7"/>
      <line x1="6" y1="9" x2="6" y2="21"/>
    </svg>
    Git
  </button>

  <div class="maistack-toolbar-spacer"></div>

  <!-- Syntax theme selector -->
  <label class="maistack-toolbar-syntax-label" for="maistack-syntax-theme-select">
    Syntax
  </label>
  <select
    id="maistack-syntax-theme-select"
    class="maistack-toolbar-syntax-select"
    value={syntaxTheme}
    onchange={handleSyntaxThemeChange}
    aria-label="Select syntax theme"
    title="Syntax theme"
  >
    {#each SYNTAX_THEME_IDS as id (id)}
      <option value={id}>{SYNTAX_THEMES[id].label}</option>
    {/each}
  </select>

  <!-- Permission mode selector -->
  <PermissionSelector mode={permissionMode} onModeChange={onPermissionModeChange} />

  <!-- Active provider button -->
  <button
    class="maistack-toolbar-btn maistack-toolbar-btn--provider"
    onclick={onOpenProviderSettings}
    aria-label="Configure AI provider: {activeProviderLabel}"
    title="Configure AI provider"
    data-testid="active-provider-badge"
  >
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true">
      <circle cx="12" cy="12" r="3"/>
      <path d="M19.07 4.93l-1.41 1.41M4.93 4.93l1.41 1.41M12 2v2M12 20v2M4.93 19.07l1.41-1.41M19.07 19.07l-1.41-1.41M2 12h2M20 12h2"/>
    </svg>
    {activeProviderLabel}
  </button>

  <!-- Dark/light theme toggle -->
  <button
    class="maistack-toolbar-btn"
    onclick={onThemeToggle}
    aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
    aria-pressed={theme === 'dark'}
    title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
  >
    {#if theme === 'dark'}
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true">
        <circle cx="12" cy="12" r="5"/>
        <line x1="12" y1="1" x2="12" y2="3"/>
        <line x1="12" y1="21" x2="12" y2="23"/>
        <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
        <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
        <line x1="1" y1="12" x2="3" y2="12"/>
        <line x1="21" y1="12" x2="23" y2="12"/>
        <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
        <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
      </svg>
    {:else}
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true">
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
      </svg>
    {/if}
  </button>

  <!-- Run panel toggle -->
  <button
    class="maistack-toolbar-btn"
    class:maistack-toolbar-btn--active={runPanelVisible}
    onclick={onToggleRunPanel}
    aria-label="Toggle run panel"
    aria-pressed={runPanelVisible}
    title="Toggle run panel"
  >
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true">
      <polygon points="5 3 19 12 5 21 5 3"/>
    </svg>
    Run
    {#if runProcessCount > 0}
      <span class="maistack-toolbar-badge" aria-label="Processes running"></span>
    {/if}
  </button>
</div>
