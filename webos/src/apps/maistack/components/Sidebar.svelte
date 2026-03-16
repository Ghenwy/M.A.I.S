<script lang="ts">
  // Sidebar: tabbed panel with "Chat" (session list) and "Files" (FileTree).
  // Sessions tab: recent conversations list + new chat button.
  // Each session row shows star/rename/delete on hover.
  // Files tab: FileTree component.

  import type { SessionMeta } from '../domain/sessions/SessionManager';
  import type { EventBus } from '../../../ipc/types';
  import FileTree from './FileTree.svelte';

  type SidebarTab = 'chat' | 'files';

  interface Props {
    sessions: SessionMeta[];
    activeSessionId: string | null;
    loadingSession: boolean;
    onNewChat: () => void;
    onLoadSession: (sessionId: string) => void;
    onRenameSession?: (sessionId: string, newTitle: string) => void;
    onToggleFavorite?: (sessionId: string) => void;
    onDeleteSession?: (sessionId: string) => void;
    onOpenFile?: (path: string) => void;
    fsRootPath?: string;
    bus?: EventBus;
  }

  const {
    sessions,
    activeSessionId,
    loadingSession,
    onNewChat,
    onLoadSession,
    onRenameSession,
    onToggleFavorite,
    onDeleteSession,
    onOpenFile,
    fsRootPath = '/',
    bus,
  }: Props = $props();

  let activeTab = $state<SidebarTab>('chat');

  // Inline rename state
  let editingId = $state<string | null>(null);
  let editingTitle = $state('');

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
</script>

<aside class="sidebar" aria-label="Sidebar">
  <!-- Brand header -- MaiStack identity -->
  <div class="sidebar-brand">
    <div class="sidebar-brand-icon" aria-hidden="true">
      <svg viewBox="0 0 20 20" fill="none" width="18" height="18">
        <defs>
          <linearGradient id="mais-brand-grad" x1="0" y1="0" x2="20" y2="20" gradientUnits="userSpaceOnUse">
            <stop stop-color="#F4783A"/>
            <stop offset="0.55" stop-color="#F26522"/>
            <stop offset="1" stop-color="#B83A0A"/>
          </linearGradient>
        </defs>
        <!-- Hexagonal MAIS+ shape -->
        <path d="M10 1.2L17.8 5.6V14.4L10 18.8L2.2 14.4V5.6L10 1.2Z" fill="url(#mais-brand-grad)"/>
        <!-- Inner hex ring -->
        <path d="M10 4L15.2 7V13L10 16L4.8 13V7L10 4Z" fill="none" stroke="rgba(255,255,255,0.25)" stroke-width="0.6"/>
        <!-- Stylized M monogram -->
        <path d="M5.8 13V8L8.5 11.2L10 9.5L11.5 11.2L14.2 8V13"
              stroke="white" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <!-- MAIS+ superscript dot -->
        <circle cx="15.5" cy="5" r="1" fill="white" opacity="0.85"/>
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
          <li class="ssi" role="listitem">
            <div class="ssi-row" class:ssi-row--active={session.id === activeSessionId}>
              <span class="ssi-dot" class:ssi-dot--fav={session.favorite} aria-hidden="true"></span>

              <button class="ssi-content"
                      onclick={() => { if (editingId !== session.id) onLoadSession(session.id); }}
                      aria-label="Load: {session.title}" title={session.title}>
                {#if editingId === session.id}
                  <input class="ssi-rename-input"
                    bind:value={editingTitle}
                    use:focusOnMount
                    onblur={commitRename}
                    onkeydown={(e) => {
                      if (e.key === 'Enter') { e.preventDefault(); commitRename(); }
                      if (e.key === 'Escape') { e.preventDefault(); cancelRename(); }
                    }}
                    onclick={(e) => e.stopPropagation()} />
                {:else}
                  <span class="ssi-title">{session.title}</span>
                {/if}
                <span class="ssi-meta">{formatDate(session.updatedAt)} · {session.messageCount} msg</span>
              </button>

              <div class="ssi-actions">
                <!-- Star -->
                <button class="ssi-action ssi-action--star" class:ssi-action--on={session.favorite}
                  onclick={(e) => { e.stopPropagation(); onToggleFavorite?.(session.id); }}
                  tabindex="-1" title={session.favorite ? 'Unfavorite' : 'Favorite'}>
                  <svg viewBox="0 0 16 16" fill={session.favorite ? 'currentColor' : 'none'}
                       stroke="currentColor" stroke-width="1.5" width="12" height="12" aria-hidden="true">
                    <polygon points="8,1.5 10,6.5 15,6.5 11,10 12.5,15 8,12 3.5,15 5,10 1,6.5 6,6.5"/>
                  </svg>
                </button>
                <!-- Rename -->
                <button class="ssi-action ssi-action--rename"
                  onclick={(e) => startRename(session, e)}
                  tabindex="-1" title="Rename">
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"
                       width="12" height="12" aria-hidden="true">
                    <path d="M11.5 2.5L13.5 4.5L6 12H4V10L11.5 2.5z"/>
                    <line x1="2" y1="14" x2="14" y2="14"/>
                  </svg>
                </button>
                <!-- Delete -->
                <button class="ssi-action ssi-action--delete"
                  onclick={(e) => { e.stopPropagation(); onDeleteSession?.(session.id); }}
                  tabindex="-1" title="Delete">
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"
                       width="12" height="12" aria-hidden="true">
                    <polyline points="2 4 14 4"/>
                    <path d="M5 4V2h6v2"/>
                    <path d="M13 4l-1 10H4L3 4"/>
                  </svg>
                </button>
              </div>
            </div>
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
      <FileTree rootPath={fsRootPath} onOpenFile={onOpenFile} {bus} />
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

  /* Session list panels */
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

  /* Session item — 3-icon row */
  .ssi {
    display: block;
  }

  .ssi-row {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 4px 6px 10px;
    border-radius: 7px;
    transition: background var(--ms-transition);
  }

  .ssi-row:hover {
    background: var(--ms-surface-hover, #F0F0F1);
  }

  .ssi-row--active {
    background: var(--ms-orange-dim, rgba(242,101,34,0.10));
    box-shadow: var(--ms-neuro-pressed, inset 2px 2px 5px rgba(0,0,0,0.06));
  }

  .ssi-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    flex-shrink: 0;
    background: var(--ms-border-hover, #D4D4D8);
    transition: background 0.15s;
  }

  .ssi-dot--fav {
    background: var(--ms-orange, #F26522);
  }

  .ssi-row--active .ssi-dot:not(.ssi-dot--fav) {
    background: var(--ms-orange, #F26522);
  }

  .ssi-content {
    flex: 1;
    min-width: 0;
    background: transparent;
    border: none;
    cursor: pointer;
    text-align: left;
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 0;
  }

  .ssi-title {
    font-size: 12px;
    font-weight: 500;
    color: var(--ms-text, #18181B);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    display: block;
  }

  .ssi-row--active .ssi-title {
    color: var(--ms-orange-dark, #C2410C);
    font-weight: 600;
  }

  .ssi-meta {
    font-size: 10.5px;
    color: var(--ms-text-tertiary, #A1A1AA);
  }

  .ssi-rename-input {
    width: 100%;
    font-size: 12px;
    font-weight: 500;
    border: 1px solid var(--ms-orange-border, rgba(242,101,34,0.4));
    border-radius: 4px;
    padding: 1px 5px;
    background: var(--ms-bg, #F9FAFB);
    color: var(--ms-text, #18181B);
    outline: none;
  }

  .ssi-actions {
    display: flex;
    align-items: center;
    gap: 1px;
    opacity: 0;
    transition: opacity 0.1s;
    flex-shrink: 0;
  }

  .ssi-row:hover .ssi-actions {
    opacity: 1;
  }

  .ssi-action {
    width: 22px;
    height: 22px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: transparent;
    border: none;
    cursor: pointer;
    border-radius: 4px;
    color: var(--ms-text-tertiary, #A1A1AA);
    transition: color 0.1s, background 0.1s;
  }

  .ssi-action:hover {
    background: var(--ms-surface-alt, #F4F4F5);
    color: var(--ms-text, #18181B);
  }

  .ssi-action--star:hover,
  .ssi-action--star.ssi-action--on {
    color: var(--ms-orange, #F26522);
  }

  .ssi-action--delete:hover {
    color: var(--os-error, #ef4444);
  }
</style>
