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
  <!-- Brand header -- MaiStack identity -->
  <div class="sidebar-brand">
    <div class="sidebar-brand-icon" aria-hidden="true">
      <svg viewBox="0 0 20 20" fill="none" width="18" height="18">
        <rect width="20" height="20" rx="5" fill="url(#brand-grad)"/>
        <path d="M5 10h10M10 5v10" stroke="white" stroke-width="2" stroke-linecap="round"/>
        <defs>
          <linearGradient id="brand-grad" x1="0" y1="0" x2="20" y2="20" gradientUnits="userSpaceOnUse">
            <stop stop-color="#F26522"/>
            <stop offset="1" stop-color="#C2410C"/>
          </linearGradient>
        </defs>
      </svg>
    </div>
    <div class="sidebar-brand-info">
      <span class="sidebar-brand-name">MaiStack</span>
      <span class="sidebar-brand-sub">AI Development</span>
    </div>
    <div class="sidebar-brand-dot" aria-label="Connected" title="Provider connected"></div>
  </div>

  <!-- Workspace section -->
  <div class="sidebar-section">
    <span class="sidebar-section-label">Workspace</span>
    <div class="sidebar-nav" role="tablist" aria-label="Sidebar navigation">
      <button
        class="sidebar-nav-item"
        class:sidebar-nav-item--active={activeTab === 'chat'}
        role="tab"
        aria-selected={activeTab === 'chat'}
        aria-controls="sidebar-panel-chat"
        onclick={() => (activeTab = 'chat')}
      >
        <svg class="sidebar-nav-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
          <path d="M14 10.67A2 2 0 0 1 12 12H4l-2.67 2V3.33A2 2 0 0 1 3.33 1H12a2 2 0 0 1 2 2v7.67z"/>
        </svg>
        <span>Chat</span>
      </button>
      <button
        class="sidebar-nav-item"
        class:sidebar-nav-item--active={activeTab === 'files'}
        role="tab"
        aria-selected={activeTab === 'files'}
        aria-controls="sidebar-panel-files"
        onclick={() => (activeTab = 'files')}
      >
        <svg class="sidebar-nav-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
          <path d="M9.5 1.5H4a1.5 1.5 0 0 0-1.5 1.5v10A1.5 1.5 0 0 0 4 14.5h8a1.5 1.5 0 0 0 1.5-1.5V6.5L9.5 1.5z"/>
          <path d="M9.5 1.5v5H14.5"/>
        </svg>
        <span>Files</span>
      </button>
    </div>
  </div>

  <!-- Chat panel content -->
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
        <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2" width="12" height="12" aria-hidden="true"><line x1="7" y1="1" x2="7" y2="13"/><line x1="1" y1="7" x2="13" y2="7"/></svg>
        New Chat
      </button>
    </div>

    {#if sessions.length === 0}
      <div class="sidebar-empty">
        <div class="sidebar-empty-icon" aria-hidden="true">
          <svg viewBox="0 0 32 32" fill="none" width="28" height="28">
            <circle cx="16" cy="16" r="14" stroke="currentColor" stroke-width="1.5" stroke-dasharray="4 2" opacity="0.4"/>
            <path d="M16 10v6l3 3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.5"/>
          </svg>
        </div>
        <span>No conversations yet</span>
      </div>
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
              <div class="sidebar-session-indicator" aria-hidden="true"></div>
              <div class="sidebar-session-body">
                <span class="sidebar-session-title">{session.title}</span>
                <span class="sidebar-session-meta">
                  {formatDate(session.updatedAt)} &middot; {session.messageCount} msg
                </span>
              </div>
            </button>
          </li>
        {/each}
      </ul>
    {/if}
  </div>

  <!-- Files panel -->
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
    width: var(--ms-sidebar-width, 260px);
    min-width: 200px;
    background: var(--ms-glass-sidebar, rgba(244,244,245,0.82));
    backdrop-filter: var(--ms-glass-blur, blur(12px));
    -webkit-backdrop-filter: var(--ms-glass-blur, blur(12px));
    border-right: 1px solid var(--ms-glass-border, rgba(255,255,255,0.6));
    overflow: hidden;
    flex-shrink: 0;
    isolation: isolate;
  }

  /* Brand header */
  .sidebar-brand {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 14px 14px 12px;
    border-bottom: 1px solid var(--ms-border, #E4E4E7);
    flex-shrink: 0;
  }

  .sidebar-brand-icon {
    width: 32px;
    height: 32px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--ms-orange-gradient, linear-gradient(135deg, #F26522, #C2410C));
    box-shadow: 0 2px 6px rgba(242, 101, 34, 0.35);
    flex-shrink: 0;
  }

  .sidebar-brand-info {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 1px;
  }

  .sidebar-brand-name {
    font-size: 13px;
    font-weight: 700;
    color: var(--ms-text, #18181B);
    letter-spacing: -0.01em;
    line-height: 1.2;
  }

  .sidebar-brand-sub {
    font-size: 10px;
    color: var(--ms-text-secondary, #71717A);
    font-weight: 400;
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }

  .sidebar-brand-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #22C55E;
    box-shadow: 0 0 0 2px rgba(34, 197, 94, 0.2);
    animation: ms-pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
    flex-shrink: 0;
  }

  /* Section */
  .sidebar-section {
    flex-shrink: 0;
  }

  .sidebar-section-label {
    display: block;
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.07em;
    color: var(--ms-text-tertiary, #A1A1AA);
    padding: 10px 14px 4px;
  }

  /* Nav items */
  .sidebar-nav {
    display: flex;
    flex-direction: column;
    gap: 1px;
    padding: 0 6px 6px;
  }

  .sidebar-nav-item {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 7px 10px;
    border: none;
    background: transparent;
    color: var(--ms-text-secondary, #71717A);
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    border-radius: 7px;
    width: 100%;
    text-align: left;
    transition: background var(--ms-transition), color var(--ms-transition);
    position: relative;
  }

  .sidebar-nav-item::before {
    content: '';
    position: absolute;
    left: 0;
    top: 50%;
    transform: translateY(-50%);
    width: 3px;
    height: 0;
    background: var(--ms-orange, #F26522);
    border-radius: 0 2px 2px 0;
    transition: height var(--ms-transition);
  }

  .sidebar-nav-item:hover {
    background: var(--ms-surface-hover, #F0F0F1);
    color: var(--ms-text, #18181B);
  }

  .sidebar-nav-item--active {
    background: var(--ms-orange-dim, rgba(242, 101, 34, 0.10));
    color: var(--ms-orange, #F26522);
    font-weight: 600;
    box-shadow: var(--ms-neuro-pressed, inset 2px 2px 5px rgba(0,0,0,0.06), inset -2px -2px 5px rgba(255,255,255,0.8));
  }

  .sidebar-nav-item--active::before {
    height: 60%;
  }

  .sidebar-nav-item:focus-visible {
    outline: 2px solid var(--ms-orange, #F26522);
    outline-offset: -2px;
  }

  .sidebar-nav-icon {
    width: 15px;
    height: 15px;
    flex-shrink: 0;
  }

  /* Chat header */
  .sidebar-chat-header {
    padding: 8px 10px;
    border-bottom: 1px solid var(--ms-border, #E4E4E7);
    flex-shrink: 0;
  }

  .sidebar-new-chat {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 7px 12px;
    background: var(--ms-orange-gradient, linear-gradient(135deg, #F26522, #C2410C));
    color: #fff;
    border: none;
    border-radius: 7px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    box-shadow: 0 2px 6px rgba(242, 101, 34, 0.30);
    transition: box-shadow var(--ms-transition), transform var(--ms-transition);
  }

  .sidebar-new-chat:hover {
    box-shadow: 0 4px 12px rgba(242, 101, 34, 0.40);
    transform: translateY(-1px);
  }

  .sidebar-new-chat:active {
    transform: translateY(0);
  }

  .sidebar-new-chat:disabled {
    opacity: 0.45;
    cursor: not-allowed;
    transform: none;
    box-shadow: none;
  }

  .sidebar-new-chat:focus-visible {
    outline: 2px solid var(--ms-orange, #F26522);
    outline-offset: 2px;
  }

  /* Empty state */
  .sidebar-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    padding: 28px 16px;
    font-size: 12px;
    color: var(--ms-text-tertiary, #A1A1AA);
    text-align: center;
  }

  .sidebar-empty-icon {
    color: var(--ms-text-tertiary, #A1A1AA);
    margin-bottom: 2px;
  }

  /* Session list */
  .sidebar-panel {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .sidebar-panel--hidden {
    display: none;
  }

  .sidebar-session-list {
    flex: 1;
    overflow-y: auto;
    list-style: none;
    margin: 0;
    padding: 4px 6px;
  }

  .sidebar-session-item {
    display: block;
  }

  .sidebar-session-btn {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    padding: 7px 10px;
    background: transparent;
    border: none;
    text-align: left;
    cursor: pointer;
    border-radius: 7px;
    transition: background var(--ms-transition);
    position: relative;
  }

  .sidebar-session-btn::before {
    content: '';
    position: absolute;
    left: 0;
    top: 50%;
    transform: translateY(-50%);
    width: 3px;
    height: 0;
    background: var(--ms-orange, #F26522);
    border-radius: 0 2px 2px 0;
    transition: height var(--ms-transition);
  }

  .sidebar-session-btn:hover {
    background: var(--ms-surface-hover, #F0F0F1);
  }

  .sidebar-session-btn--active {
    background: var(--ms-orange-dim, rgba(242, 101, 34, 0.10));
    box-shadow: var(--ms-neuro-pressed, inset 2px 2px 5px rgba(0,0,0,0.06), inset -2px -2px 5px rgba(255,255,255,0.8));
  }

  .sidebar-session-btn--active::before {
    height: 55%;
  }

  .sidebar-session-btn:focus-visible {
    outline: 2px solid var(--ms-orange, #F26522);
    outline-offset: -2px;
  }

  .sidebar-session-indicator {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--ms-border-hover, #D4D4D8);
    flex-shrink: 0;
  }

  .sidebar-session-btn--active .sidebar-session-indicator {
    background: var(--ms-orange, #F26522);
  }

  .sidebar-session-body {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .sidebar-session-title {
    font-size: 12px;
    font-weight: 500;
    color: var(--ms-text, #18181B);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    display: block;
  }

  .sidebar-session-btn--active .sidebar-session-title {
    color: var(--ms-orange-dark, #C2410C);
    font-weight: 600;
  }

  .sidebar-session-meta {
    font-size: 10.5px;
    color: var(--ms-text-tertiary, #A1A1AA);
  }
</style>
