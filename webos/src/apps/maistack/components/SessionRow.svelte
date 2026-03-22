<script lang="ts">
  import type { SessionMeta } from '../domain/sessions/SessionManager';

  interface Props {
    session: SessionMeta;
    isActive: boolean;
    isEditing: boolean;
    editingTitle: string;
    onLoad: () => void;
    onToggleFavorite: () => void;
    onRenameStart: (e: Event) => void;
    onDelete: () => void;
    onTitleChange: (value: string) => void;
    onRenameCommit: () => void;
    onRenameCancel: () => void;
    onFocusOnMount?: (node: HTMLInputElement) => object;
  }

  const {
    session,
    isActive,
    isEditing,
    editingTitle,
    onLoad,
    onToggleFavorite,
    onRenameStart,
    onDelete,
    onTitleChange,
    onRenameCommit,
    onRenameCancel,
    onFocusOnMount = focusOnMountDefault,
  }: Props = $props();

  function formatDate(ts: number): string {
    const d = new Date(ts);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffDay = Math.floor(diffMs / 86400000);
    if (diffDay === 0) return 'Today';
    if (diffDay === 1) return 'Yesterday';
    if (diffDay < 7) return `${diffDay} days ago`;
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }

  function focusOnMountDefault(node: HTMLInputElement): object {
    node.focus();
    node.select();
    return {};
  }
</script>

<li class="ssi" role="listitem">
  <div class="ssi-row" class:ssi-row--active={isActive}>
    <span class="ssi-dot" class:ssi-dot--fav={session.favorite} aria-hidden="true"></span>

    <button
      class="ssi-content"
      onclick={onLoad}
      aria-label="Load: {session.title}"
      title={session.title}
    >
      {#if isEditing}
        <input
          class="ssi-rename-input"
          value={editingTitle}
          oninput={(e) => onTitleChange(e.currentTarget.value)}
          onblur={onRenameCommit}
          onkeydown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              onRenameCommit();
            }
            if (e.key === 'Escape') {
              e.preventDefault();
              onRenameCancel();
            }
          }}
          onclick={(e) => e.stopPropagation()}
          use:onFocusOnMount
        />
      {:else}
        <span class="ssi-title">{session.title}</span>
      {/if}
      <span class="ssi-meta">{formatDate(session.updatedAt)} · {session.messageCount} msg</span>
    </button>

    <div class="ssi-actions">
      <!-- Star -->
      <button
        class="ssi-action ssi-action--star"
        class:ssi-action--on={session.favorite}
        onclick={(e) => {
          e.stopPropagation();
          onToggleFavorite();
        }}
        tabindex="-1"
        title={session.favorite ? 'Unfavorite' : 'Favorite'}
        aria-label={session.favorite ? 'Unfavorite session' : 'Favorite session'}
      >
        <svg
          viewBox="0 0 16 16"
          fill={session.favorite ? 'currentColor' : 'none'}
          stroke="currentColor"
          stroke-width="1.5"
          width="12"
          height="12"
          aria-hidden="true"
        >
          <polygon points="8,1.5 10,6.5 15,6.5 11,10 12.5,15 8,12 3.5,15 5,10 1,6.5 6,6.5" />
        </svg>
      </button>
      <!-- Rename -->
      <button
        class="ssi-action ssi-action--rename"
        onclick={onRenameStart}
        tabindex="-1"
        title="Rename"
        aria-label="Rename session"
      >
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          width="12"
          height="12"
          aria-hidden="true"
        >
          <path d="M11.5 2.5L13.5 4.5L6 12H4V10L11.5 2.5z" />
          <line x1="2" y1="14" x2="14" y2="14" />
        </svg>
      </button>
      <!-- Delete -->
      <button
        class="ssi-action ssi-action--delete"
        onclick={(e) => {
          e.stopPropagation();
          onDelete();
        }}
        tabindex="-1"
        title="Delete"
        aria-label="Delete session"
      >
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          width="12"
          height="12"
          aria-hidden="true"
        >
          <polyline points="2 4 14 4" />
          <path d="M5 4V2h6v2" />
          <path d="M13 4l-1 10H4L3 4" />
        </svg>
      </button>
    </div>
  </div>
</li>
