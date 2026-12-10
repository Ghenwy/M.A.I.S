<script lang="ts">
  import type { SessionMeta } from '../domain/sessions/SessionManager';
  import SessionRow from './SessionRow.svelte';

  interface Props {
    sessions: SessionMeta[];
    activeSessionId: string | null;
    onNewChat: () => void;
    /** True while a session is being created or restored: a click would be dropped. */
    sessionLoading?: boolean;
    onLoadSession: (sessionId: string) => void;
    onRenameSession?: (sessionId: string, newTitle: string) => void;
    onToggleFavorite?: (sessionId: string) => void;
    onDeleteSession?: (sessionId: string) => void;
  }

  const {
    sessions,
    activeSessionId,
    onNewChat,
    sessionLoading = false,
    onLoadSession,
    onRenameSession,
    onToggleFavorite,
    onDeleteSession,
  }: Props = $props();

  let editingId = $state<string | null>(null);
  let editingTitle = $state('');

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

  function focusOnMount(node: HTMLInputElement): object {
    node.focus();
    node.select();
    return {};
  }
</script>

<div class="sidebar-chat-header">
  <button
    class="sidebar-new-chat"
    onclick={onNewChat}
    aria-label="New chat"
    aria-disabled={sessionLoading}
    disabled={sessionLoading}
  >
    <svg
      viewBox="0 0 14 14"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      width="12"
      height="12"
      aria-hidden="true"
    >
      <line x1="7" y1="1" x2="7" y2="13" />
      <line x1="1" y1="7" x2="13" y2="7" />
    </svg>
    New Chat
  </button>
</div>

{#if sessions.length === 0}
  <div class="sidebar-empty">
    <div class="sidebar-empty-icon" aria-hidden="true">
      <svg viewBox="0 0 32 32" fill="none" width="28" height="28">
        <circle
          cx="16"
          cy="16"
          r="14"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-dasharray="4 2"
          opacity="0.4"
        />
        <path
          d="M16 10v6l3 3"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          opacity="0.5"
        />
      </svg>
    </div>
    <span>No conversations yet</span>
  </div>
{:else}
  <ul class="sidebar-session-list" role="list" aria-label="Recent conversations">
    {#each sessions as session (session.id)}
      <SessionRow
        session={session}
        isActive={session.id === activeSessionId}
        isEditing={editingId === session.id}
        editingTitle={editingTitle}
        onLoad={() => {
          if (editingId !== session.id) onLoadSession(session.id);
        }}
        onToggleFavorite={() => onToggleFavorite?.(session.id)}
        onRenameStart={(e: Event) => startRename(session, e)}
        onDelete={() => onDeleteSession?.(session.id)}
        onTitleChange={(value: string) => (editingTitle = value)}
        onRenameCommit={commitRename}
        onRenameCancel={cancelRename}
        onFocusOnMount={focusOnMount}
      />
    {/each}
  </ul>
{/if}
