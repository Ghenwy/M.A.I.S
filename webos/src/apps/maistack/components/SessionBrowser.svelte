<script lang="ts">
  // SessionBrowser: full-page modal showing all saved sessions.
  // Features: sort by date (favorites first), search by title, load, rename, star, delete.

  import type { SessionMeta } from '../domain/sessions/SessionManager';
  import { filterAndSort, formatSessionDate } from '../domain/sessions/SessionFilters';
  import './session-browser.css';

  interface Props {
    sessions: SessionMeta[];
    activeSessionId: string | null;
    onLoadSession: (sessionId: string) => void;
    onDeleteSession?: (sessionId: string) => void;
    onRenameSession?: (sessionId: string, newTitle: string) => void;
    onToggleFavorite?: (sessionId: string) => void;
    onExportSession?: (sessionId: string, format: 'md' | 'json') => void;
    onClose: () => void;
  }

  const {
    sessions,
    activeSessionId,
    onLoadSession,
    onDeleteSession,
    onRenameSession,
    onToggleFavorite,
    onExportSession,
    onClose,
  }: Props = $props();

  let searchQuery = $state('');

  // Inline rename state
  let editingId = $state<string | null>(null);
  let editingTitle = $state('');

  // Use domain logic for filtering and sorting
  const sortedSessions = $derived(filterAndSort(sessions, searchQuery));

  function startRename(session: SessionMeta, e: Event): void {
    e.stopPropagation();
    editingId = session.id;
    editingTitle = session.title;
  }

  function commitRename(): void {
    if (editingId && editingTitle.trim()) {
      onRenameSession?.(editingId, editingTitle.trim());
    }
    editingId = null;
  }

  function cancelRename(): void {
    editingId = null;
  }

  // Svelte action: auto-focus + select-all on input mount
  function focusOnMount(node: HTMLInputElement): object {
    node.focus();
    node.select();
    return {};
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

<div
  class="session-browser-backdrop"
  role="dialog"
  aria-modal="true"
  aria-label="Session browser"
  tabindex="-1"
  onkeydown={handleKeydown}
>
  <div
    class="session-browser-backdrop-click"
    onclick={onClose}
    onkeydown={(e) => { if (e.key === 'Escape') onClose(); }}
    aria-hidden="true"
    role="presentation"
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
              class:sb-item--fav={session.favorite}
              role="listitem"
            >
              <button
                class="sb-item-main"
                onclick={() => handleLoad(session.id)}
                aria-label="Load session: {session.title}"
              >
                <div class="sb-item-title">
                  {#if session.favorite}
                    <span class="sb-fav-dot" aria-label="Favorite" title="Favorite" aria-hidden="true">
                      <svg viewBox="0 0 12 12" fill="currentColor" stroke="none" width="10" height="10" aria-hidden="true">
                        <polygon points="6,1 7.5,4.5 11,4.5 8.5,7 9.5,11 6,9 2.5,11 3.5,7 1,4.5 4.5,4.5"/>
                      </svg>
                    </span>
                  {/if}
                  {#if session.id === activeSessionId}
                    <span class="sb-active-dot" aria-hidden="true"></span>
                  {/if}
                  {#if editingId === session.id}
                    <input
                      class="sb-rename-input"
                      bind:value={editingTitle}
                      use:focusOnMount
                      onblur={commitRename}
                      onkeydown={(e) => {
                        if (e.key === 'Enter') { e.preventDefault(); commitRename(); }
                        if (e.key === 'Escape') { e.preventDefault(); cancelRename(); }
                      }}
                      onclick={(e) => e.stopPropagation()}
                    />
                  {:else}
                    {session.title}
                  {/if}
                </div>
                <div class="sb-item-meta">
                  <span class="sb-item-provider">{session.providerId}</span>
                  <span>&middot;</span>
                  <span>{session.messageCount} messages</span>
                  <span>&middot;</span>
                  <span>{formatSessionDate(session.updatedAt)}</span>
                </div>
              </button>

              <!-- Action buttons: export, star, rename, delete -->
              <div class="sb-item-actions">
                {#if onExportSession}
                  <div class="sb-export-dropdown">
                    <button
                      class="sb-action-btn sb-action-btn--export"
                      title="Export session"
                      aria-label="Export session: {session.title}"
                    >
                      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"
                           width="13" height="13" aria-hidden="true">
                        <path d="M2 14h12M8 2v8M5 7l3 3 3-3"/>
                      </svg>
                    </button>
                    <div class="sb-export-menu">
                      <button
                        class="sb-export-option"
                        onclick={(e) => { e.stopPropagation(); onExportSession?.(session.id, 'md'); }}
                      >
                        Markdown
                      </button>
                      <button
                        class="sb-export-option"
                        onclick={(e) => { e.stopPropagation(); onExportSession?.(session.id, 'json'); }}
                      >
                        JSON
                      </button>
                    </div>
                  </div>
                {/if}
                {#if onToggleFavorite}
                  <button
                    class="sb-action-btn sb-action-btn--star"
                    class:sb-action-btn--on={session.favorite}
                    onclick={(e) => { e.stopPropagation(); onToggleFavorite?.(session.id); }}
                    aria-label={session.favorite ? 'Remove from favorites' : 'Add to favorites'}
                    title={session.favorite ? 'Unfavorite' : 'Favorite'}
                  >
                    <svg viewBox="0 0 16 16" fill={session.favorite ? 'currentColor' : 'none'}
                         stroke="currentColor" stroke-width="1.5" width="13" height="13" aria-hidden="true">
                      <polygon points="8,1.5 10,6.5 15,6.5 11,10 12.5,15 8,12 3.5,15 5,10 1,6.5 6,6.5"/>
                    </svg>
                  </button>
                {/if}
                {#if onRenameSession}
                  <button
                    class="sb-action-btn sb-action-btn--rename"
                    onclick={(e) => startRename(session, e)}
                    aria-label="Rename session: {session.title}"
                    title="Rename"
                  >
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"
                         width="13" height="13" aria-hidden="true">
                      <path d="M11.5 2.5L13.5 4.5L6 12H4V10L11.5 2.5z"/>
                      <line x1="2" y1="14" x2="14" y2="14"/>
                    </svg>
                  </button>
                {/if}
                {#if onDeleteSession}
                  <button
                    class="sb-action-btn sb-action-btn--delete"
                    onclick={(e) => { e.stopPropagation(); onDeleteSession?.(session.id); }}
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
              </div>
            </li>
          {/each}
        </ul>
      {/if}
    </div>
  </div>
</div>
