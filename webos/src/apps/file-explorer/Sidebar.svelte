<script lang="ts">
  import { createEventDispatcher } from 'svelte';

  interface Props {
    currentPath: string;
    quickAccessPaths?: string[];
  }

  let { currentPath, quickAccessPaths = [] }: Props = $props();
  const dispatch = createEventDispatcher<{ navigate: string; unpin: string }>();

  const favorites = [
    { path: '/home', label: 'Home', icon: '🏠' },
    { path: '/documents', label: 'Documents', icon: '📚' },
    { path: '/downloads', label: 'Downloads', icon: '⬇️' },
    { path: '/pictures', label: 'Pictures', icon: '🖼️' },
    { path: '/music', label: 'Music', icon: '🎵' },
    { path: '/videos', label: 'Videos', icon: '🎬' },
  ];

  function handleNavigate(path: string) {
    dispatch('navigate', path);
  }

  function handleUnpin(path: string, e: MouseEvent) {
    e.stopPropagation();
    dispatch('unpin', path);
  }

  function handleGoUp() {
    const parts = currentPath.split('/').filter(p => p.length > 0);
    if (parts.length > 1) {
      parts.pop();
      dispatch('navigate', '/' + parts.join('/'));
    } else if (currentPath !== '/') {
      dispatch('navigate', '/');
    }
  }

  function labelFromPath(path: string): string {
    const name = path.split('/').filter(p => p.length > 0).pop();
    return name || '/';
  }
</script>

<div class="sidebar">
  <div class="sidebar-header">
    <button
      class="nav-btn"
      title="Up one level"
      onclick={handleGoUp}
    >
      ⬆️
    </button>
  </div>

  <div class="sidebar-section">
    <div class="section-title">Favorites</div>
    <nav class="favorites-list">
      {#each favorites as fav (fav.path)}
        <button
          class="favorite-item {currentPath === fav.path ? 'active' : ''}"
          onclick={() => handleNavigate(fav.path)}
          title={fav.path}
        >
          <span class="favorite-icon">{fav.icon}</span>
          <span class="favorite-label">{fav.label}</span>
        </button>
      {/each}
    </nav>
  </div>

  <div class="sidebar-section">
    <div class="section-title">Quick Access</div>
    <nav class="quick-access">
      <button
        class="quick-access-item {currentPath === '/' ? 'active' : ''}"
        onclick={() => handleNavigate('/')}
        title="/"
      >
        <span class="qa-icon">💾</span>
        <span class="qa-label">Root (/)</span>
      </button>
      {#each quickAccessPaths as pinPath (pinPath)}
        <div class="qa-row {currentPath === pinPath ? 'active' : ''}">
          <button
            class="quick-access-item qa-navigate"
            onclick={() => handleNavigate(pinPath)}
            title={pinPath}
          >
            <span class="qa-icon">📁</span>
            <span class="qa-label">{labelFromPath(pinPath)}</span>
          </button>
          <button
            class="qa-unpin"
            title="Remove from Quick Access"
            onclick={(e) => handleUnpin(pinPath, e)}
            aria-label="Unpin {labelFromPath(pinPath)}"
          >
            ×
          </button>
        </div>
      {/each}
    </nav>
  </div>

  <div class="sidebar-footer">
    <div class="path-display">{currentPath}</div>
  </div>
</div>

<style>
  .sidebar {
    display: flex;
    flex-direction: column;
    width: 200px;
    background-color: var(--os-surface-soft);
    border-right: 1px solid var(--os-border-subtle);
    padding: var(--os-space-2);
    gap: var(--os-space-3);
    font-family: var(--os-font-ui);
  }

  .sidebar-header {
    display: flex;
    gap: var(--os-space-2);
  }

  .nav-btn {
    flex: 1;
    padding: var(--os-space-2);
    border: 1px solid var(--os-border-default);
    border-radius: var(--os-radius-sm);
    background-color: var(--os-surface-raised);
    cursor: pointer;
    transition: background-color var(--os-dur-fast) var(--os-ease-default);
    font-size: 1rem;
  }

  .nav-btn:hover {
    background-color: var(--os-accent-subtle);
  }

  .sidebar-section {
    display: flex;
    flex-direction: column;
    gap: var(--os-space-2);
  }

  .section-title {
    font-size: var(--os-text-xs);
    font-weight: var(--os-weight-semibold);
    color: var(--os-text-muted);
    text-transform: uppercase;
    padding: 0 var(--os-space-2);
  }

  .favorites-list,
  .quick-access {
    display: flex;
    flex-direction: column;
    gap: var(--os-space-1);
  }

  .favorite-item,
  .quick-access-item {
    display: flex;
    align-items: center;
    gap: var(--os-space-2);
    padding: var(--os-space-2);
    border: none;
    border-radius: var(--os-radius-sm);
    background: transparent;
    color: var(--os-text-primary);
    cursor: pointer;
    font-size: var(--os-text-sm);
    text-align: left;
    transition:
      background-color var(--os-dur-fast) var(--os-ease-default),
      color var(--os-dur-fast) var(--os-ease-default);
  }

  .favorite-item:hover,
  .quick-access-item:hover {
    background-color: var(--os-surface-raised);
    color: var(--os-accent);
  }

  .favorite-item.active {
    background-color: var(--os-accent-subtle);
    color: var(--os-accent);
    font-weight: var(--os-weight-semibold);
  }

  .favorite-icon {
    font-size: 1.25rem;
    min-width: 1.25rem;
    text-align: center;
  }

  .favorite-label {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .qa-icon {
    font-size: 1rem;
    min-width: 1rem;
    text-align: center;
  }

  .qa-label {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .qa-row {
    display: flex;
    align-items: center;
    border-radius: var(--os-radius-sm);
    transition: background-color var(--os-dur-fast) var(--os-ease-default);
  }

  .qa-row.active {
    background-color: var(--os-accent-subtle);
  }

  .qa-row.active .qa-navigate {
    color: var(--os-accent);
    font-weight: var(--os-weight-semibold);
  }

  .qa-navigate {
    flex: 1;
    min-width: 0;
    padding-right: var(--os-space-1);
  }

  .qa-unpin {
    flex-shrink: 0;
    width: 20px;
    height: 20px;
    border: none;
    border-radius: var(--os-radius-sm);
    background: transparent;
    color: var(--os-text-muted);
    cursor: pointer;
    font-size: 1rem;
    line-height: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    opacity: 0;
    transition: opacity var(--os-dur-fast) var(--os-ease-default),
                background-color var(--os-dur-fast) var(--os-ease-default),
                color var(--os-dur-fast) var(--os-ease-default);
  }

  .qa-row:hover .qa-unpin {
    opacity: 1;
  }

  .qa-unpin:hover {
    background-color: var(--os-error-subtle);
    color: var(--os-error);
  }

  .sidebar-footer {
    display: flex;
    flex-direction: column;
    gap: var(--os-space-2);
    padding-top: var(--os-space-2);
    border-top: 1px solid var(--os-border-subtle);
    margin-top: auto;
  }

  .path-display {
    font-size: var(--os-text-xs);
    color: var(--os-text-muted);
    word-break: break-word;
    padding: 0 var(--os-space-2);
  }

  @media (prefers-reduced-motion: reduce) {
    .sidebar-item, .nav-item { transition: none; }
  }
</style>
