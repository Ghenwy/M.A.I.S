<script lang="ts">
  // Sidebar: tabbed panel with "Chat" (session list) and "Files" (FileTree).
  // Sessions tab: recent conversations list + new chat button.
  // Files tab: FileTree component.

  import type { SessionMeta } from '../domain/sessions/SessionManager';
  import FileTree from './FileTree.svelte';

  type SidebarTab = 'chat' | 'files';

  interface Props {
    sessions: SessionMeta[];
    activeSessionId: string | null;
    loadingSession: boolean;
    onNewChat: () => void;
    onLoadSession: (sessionId: string) => void;
    onOpenFile?: (path: string) => void;
    // Root path for the file tree
    fsRootPath?: string;
  }

  const {
    sessions,
    activeSessionId,
    loadingSession,
    onNewChat,
    onLoadSession,
    onOpenFile,
    fsRootPath = '/',
  }: Props = $props();

  let activeTab = $state<SidebarTab>('chat');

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
</script>

<aside class="sidebar" aria-label="Sidebar">
  <!-- Tab bar -->
  <div class="sidebar-tabs" role="tablist" aria-label="Sidebar tabs">
    <button
      class="sidebar-tab"
      class:sidebar-tab--active={activeTab === 'chat'}
      role="tab"
      aria-selected={activeTab === 'chat'}
      aria-controls="sidebar-panel-chat"
      id="sidebar-tab-chat"
      onclick={() => (activeTab = 'chat')}
    >
      Chat
    </button>
    <button
      class="sidebar-tab"
      class:sidebar-tab--active={activeTab === 'files'}
      role="tab"
      aria-selected={activeTab === 'files'}
      aria-controls="sidebar-panel-files"
      id="sidebar-tab-files"
      onclick={() => (activeTab = 'files')}
    >
      Files
    </button>
  </div>

  <!-- Chat tab -->
  <div
    class="sidebar-panel"
    class:sidebar-panel--hidden={activeTab !== 'chat'}
    id="sidebar-panel-chat"
    role="tabpanel"
    aria-labelledby="sidebar-tab-chat"
  >
    <div class="sidebar-chat-header">
      <button
        class="sidebar-new-chat"
        onclick={onNewChat}
        disabled={loadingSession}
        aria-label="New chat"
      >
        + New Chat
      </button>
    </div>

    {#if sessions.length === 0}
      <div class="sidebar-empty">No conversations yet</div>
    {:else}
      <ul class="sidebar-session-list" role="list" aria-label="Recent conversations">
        {#each sessions as session (session.id)}
          <li class="sidebar-session-item" role="listitem">
            <button
              class="sidebar-session-btn"
              class:sidebar-session-btn--active={session.id === activeSessionId}
              onclick={() => onLoadSession(session.id)}
              aria-label="Load session: {session.title}"
              title={session.title}
            >
              <span class="sidebar-session-title">{session.title}</span>
              <span class="sidebar-session-meta">
                {formatDate(session.updatedAt)} &middot; {session.messageCount} msg
              </span>
            </button>
          </li>
        {/each}
      </ul>
    {/if}
  </div>

  <!-- Files tab -->
  <div
    class="sidebar-panel"
    class:sidebar-panel--hidden={activeTab !== 'files'}
    id="sidebar-panel-files"
    role="tabpanel"
    aria-labelledby="sidebar-tab-files"
  >
    {#if activeTab === 'files'}
      <FileTree rootPath={fsRootPath} onOpenFile={onOpenFile} />
    {/if}
  </div>
</aside>

<style>
  .sidebar {
    display: flex;
    flex-direction: column;
    width: 250px;
    min-width: 200px;
    max-width: 320px;
    border-right: 1px solid var(--os-border);
    background: var(--os-surface);
    overflow: hidden;
    flex-shrink: 0;
  }

  .sidebar-tabs {
    display: flex;
    border-bottom: 1px solid var(--os-border);
    flex-shrink: 0;
  }

  .sidebar-tab {
    flex: 1;
    padding: 8px 12px;
    border: none;
    background: transparent;
    color: var(--os-text-secondary, #888);
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    border-bottom: 2px solid transparent;
    transition: color 0.15s, border-color 0.15s;
  }

  .sidebar-tab:hover {
    color: var(--os-text);
  }

  .sidebar-tab--active {
    color: var(--os-accent);
    border-bottom-color: var(--os-accent);
  }

  .sidebar-tab:focus-visible {
    outline: 2px solid var(--os-accent);
    outline-offset: -2px;
  }

  .sidebar-panel {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .sidebar-panel--hidden {
    display: none;
  }

  /* Chat panel */
  .sidebar-chat-header {
    padding: 8px 10px;
    border-bottom: 1px solid var(--os-border);
    flex-shrink: 0;
  }

  .sidebar-new-chat {
    width: 100%;
    padding: 6px 10px;
    background: var(--os-accent);
    color: var(--os-text-inverse);
    border: none;
    border-radius: 6px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    transition: opacity 0.15s;
  }

  .sidebar-new-chat:hover {
    opacity: 0.88;
  }

  .sidebar-new-chat:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .sidebar-new-chat:focus-visible {
    outline: 2px solid var(--os-accent);
    outline-offset: 2px;
  }

  .sidebar-empty {
    padding: 20px 12px;
    font-size: 12px;
    color: var(--os-text-secondary, #888);
    text-align: center;
  }

  .sidebar-session-list {
    flex: 1;
    overflow-y: auto;
    list-style: none;
    margin: 0;
    padding: 4px 0;
  }

  .sidebar-session-item {
    display: block;
  }

  .sidebar-session-btn {
    display: flex;
    flex-direction: column;
    gap: 2px;
    width: 100%;
    padding: 6px 10px;
    background: transparent;
    border: none;
    text-align: left;
    cursor: pointer;
    border-radius: 0;
    transition: background 0.1s;
  }

  .sidebar-session-btn:hover {
    background: color-mix(in srgb, var(--os-accent) 8%, transparent);
  }

  .sidebar-session-btn--active {
    background: color-mix(in srgb, var(--os-accent) 14%, transparent);
    border-left: 2px solid var(--os-accent);
  }

  .sidebar-session-btn:focus-visible {
    outline: 2px solid var(--os-accent);
    outline-offset: -2px;
  }

  .sidebar-session-title {
    font-size: 12px;
    color: var(--os-text);
    font-weight: 500;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    display: block;
    max-width: 100%;
  }

  .sidebar-session-meta {
    font-size: 10px;
    color: var(--os-text-secondary, #888);
  }
</style>
