<script lang="ts">
  // SessionBrowser: full-page modal showing all saved sessions.
  // Features: sort by date, search by content/title, load, delete, preview.

  import type { SessionMeta } from '../domain/sessions/SessionManager';

  interface Props {
    sessions: SessionMeta[];
    activeSessionId: string | null;
    onLoadSession: (sessionId: string) => void;
    onDeleteSession?: (sessionId: string) => void;
    onClose: () => void;
  }

  const {
    sessions,
    activeSessionId,
    onLoadSession,
    onDeleteSession,
    onClose,
  }: Props = $props();

  let searchQuery = $state('');

  const filteredSessions = $derived(
    searchQuery.trim().length === 0
      ? sessions
      : sessions.filter((s) => {
          const q = searchQuery.toLowerCase();
          return s.title.toLowerCase().includes(q);
        }),
  );

  // Sessions are already sorted by updatedAt desc from SessionManager.listSessions()
  const sortedSessions = $derived([...filteredSessions].sort((a, b) => b.updatedAt - a.updatedAt));

  function formatDate(ts: number): string {
    const d = new Date(ts);
    return d.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function handleKeydown(e: KeyboardEvent): void {
    if (e.key === 'Escape') {
      onClose();
    }
  }

  function handleLoad(sessionId: string): void {
    onLoadSession(sessionId);
    onClose();
  }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  class="session-browser-backdrop"
  role="dialog"
  aria-modal="true"
  aria-label="Session browser"
  onkeydown={handleKeydown}
>
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <div
    class="session-browser-backdrop-click"
    onclick={onClose}
    aria-hidden="true"
  ></div>

  <div class="session-browser">
    <!-- Header -->
    <div class="sb-header">
      <h2 class="sb-title">Sessions</h2>
      <span class="sb-count">{sortedSessions.length} of {sessions.length}</span>
      <button
        class="sb-close"
        onclick={onClose}
        aria-label="Close session browser"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16" aria-hidden="true">
          <line x1="18" y1="6" x2="6" y2="18"/>
          <line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
      </button>
    </div>

    <!-- Search -->
    <div class="sb-search-row">
      <label for="sb-search" class="sb-search-label">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true">
          <circle cx="11" cy="11" r="8"/>
          <line x1="21" y1="21" x2="16.65" y2="16.65"/>
        </svg>
      </label>
      <input
        id="sb-search"
        class="sb-search"
        type="search"
        bind:value={searchQuery}
        placeholder="Search sessions..."
        aria-label="Search sessions"
      />
    </div>

    <!-- Session list -->
    <div class="sb-list-wrapper">
      {#if sortedSessions.length === 0}
        <div class="sb-empty">
          {#if searchQuery.trim().length > 0}
            No sessions match "{searchQuery}"
          {:else}
            No sessions yet
          {/if}
        </div>
      {:else}
        <ul class="sb-list" role="list">
          {#each sortedSessions as session (session.id)}
            <li
              class="sb-item"
              class:sb-item--active={session.id === activeSessionId}
              role="listitem"
            >
              <button
                class="sb-item-main"
                onclick={() => handleLoad(session.id)}
                aria-label="Load session: {session.title}"
              >
                <div class="sb-item-title">
                  {#if session.id === activeSessionId}
                    <span class="sb-active-dot" aria-hidden="true"></span>
                  {/if}
                  {session.title}
                </div>
                <div class="sb-item-meta">
                  <span class="sb-item-provider">{session.providerId}</span>
                  <span>&middot;</span>
                  <span>{session.messageCount} messages</span>
                  <span>&middot;</span>
                  <span>{formatDate(session.updatedAt)}</span>
                </div>
              </button>
              {#if onDeleteSession}
                <button
                  class="sb-delete-btn"
                  onclick={() => onDeleteSession?.(session.id)}
                  aria-label="Delete session: {session.title}"
                  title="Delete"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="13" height="13" aria-hidden="true">
                    <polyline points="3 6 5 6 21 6"/>
                    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                    <path d="M10 11v6"/>
                    <path d="M14 11v6"/>
                  </svg>
                </button>
              {/if}
            </li>
          {/each}
        </ul>
      {/if}
    </div>
  </div>
</div>

<style>
  .session-browser-backdrop {
    position: absolute;
    inset: 0;
    z-index: 200;
    display: flex;
    align-items: center;
    justify-content: center;
    background: color-mix(in srgb, var(--os-bg) 60%, transparent);
    backdrop-filter: blur(4px);
  }

  .session-browser-backdrop-click {
    position: absolute;
    inset: 0;
    cursor: pointer;
  }

  .session-browser {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    width: min(680px, calc(100% - 40px));
    max-height: calc(100% - 60px);
    background: var(--os-surface);
    border: 1px solid var(--os-border);
    border-radius: var(--os-radius-lg, 10px);
    box-shadow: 0 8px 32px var(--os-shadow-base);
    overflow: hidden;
  }

  /* Header */
  .sb-header {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 14px 16px;
    border-bottom: 1px solid var(--os-border);
    flex-shrink: 0;
  }

  .sb-title {
    font-size: 15px;
    font-weight: 700;
    color: var(--os-text);
    margin: 0;
    flex: 1;
  }

  .sb-count {
    font-size: 11px;
    color: var(--os-text-secondary, #888);
    flex-shrink: 0;
  }

  .sb-close {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    background: transparent;
    border: 1px solid var(--os-border);
    border-radius: 6px;
    color: var(--os-text-secondary, #888);
    cursor: pointer;
    flex-shrink: 0;
    transition: background 0.1s, color 0.1s;
  }

  .sb-close:hover { background: color-mix(in srgb, var(--os-error, #ef4444) 15%, transparent); color: var(--os-error, #ef4444); }
  .sb-close:focus-visible { outline: 2px solid var(--os-accent); outline-offset: 1px; }

  /* Search */
  .sb-search-row {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 16px;
    border-bottom: 1px solid var(--os-border);
    flex-shrink: 0;
  }

  .sb-search-label {
    color: var(--os-text-secondary, #888);
    flex-shrink: 0;
    display: flex;
    align-items: center;
  }

  .sb-search {
    flex: 1;
    background: var(--os-input-bg, var(--os-bg));
    border: 1px solid var(--os-border);
    border-radius: 6px;
    padding: 6px 10px;
    color: var(--os-text);
    font-size: 13px;
    outline: none;
    transition: border-color 0.15s;
  }

  .sb-search:focus { border-color: var(--os-accent); }

  /* List */
  .sb-list-wrapper {
    flex: 1;
    overflow-y: auto;
    min-height: 0;
  }

  .sb-empty {
    padding: 30px 16px;
    text-align: center;
    color: var(--os-text-secondary, #888);
    font-size: 13px;
  }

  .sb-list {
    list-style: none;
    margin: 0;
    padding: 6px 0;
  }

  .sb-item {
    display: flex;
    align-items: stretch;
    border-bottom: 1px solid var(--os-border);
    transition: background 0.1s;
  }

  .sb-item:hover { background: color-mix(in srgb, var(--os-accent) 5%, transparent); }
  .sb-item--active { background: color-mix(in srgb, var(--os-accent) 10%, transparent); }

  .sb-item-main {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 10px 16px;
    background: transparent;
    border: none;
    text-align: left;
    cursor: pointer;
    min-width: 0;
  }

  .sb-item-main:focus-visible { outline: 2px solid var(--os-accent); outline-offset: -2px; }

  .sb-item-title {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    font-weight: 500;
    color: var(--os-text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .sb-active-dot {
    display: inline-block;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--os-accent);
    flex-shrink: 0;
  }

  .sb-item-meta {
    display: flex;
    gap: 5px;
    font-size: 11px;
    color: var(--os-text-secondary, #888);
    flex-wrap: wrap;
  }

  .sb-item-provider {
    background: color-mix(in srgb, var(--os-accent) 12%, transparent);
    color: var(--os-accent);
    padding: 1px 5px;
    border-radius: 4px;
    font-size: 10px;
    font-weight: 600;
  }

  .sb-delete-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0 12px;
    background: transparent;
    border: none;
    cursor: pointer;
    color: var(--os-error, #ef4444);
    opacity: 0;
    transition: opacity 0.15s;
    flex-shrink: 0;
  }

  .sb-item:hover .sb-delete-btn { opacity: 0.5; }
  .sb-delete-btn:hover { opacity: 1 !important; }
  .sb-delete-btn:focus-visible { outline: 2px solid var(--os-accent); opacity: 1; }
</style>
