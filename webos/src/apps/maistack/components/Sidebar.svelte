<script lang="ts">
  // Sidebar: tabbed panel with "Chat" (session list) and "Files" (FileTree).
  // Sessions tab: recent conversations list + new chat button.
  // Each session row shows star/rename/delete on hover.
  // Files tab: FileTree component.

  import type { SessionMeta } from '../domain/sessions/SessionManager';
  import type { EventBus } from '../../../ipc/types';
  import FileTree from './FileTree.svelte';

  type SidebarTab = 'chat' | 'files';

  type CheckStatus = 'idle' | 'checking' | 'ok' | 'error';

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
    activeModelLabel?: string;
    providerCheckStatus?: CheckStatus;
    onCheckProvider?: () => void;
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
    activeModelLabel = '',
    providerCheckStatus = 'idle',
    onCheckProvider,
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

  <!-- Model chip -->
  {#if activeModelLabel}
    <div class="sidebar-model-row">
      <button
        class="sidebar-model-chip"
        class:sidebar-model-chip--ok={providerCheckStatus === 'ok'}
        class:sidebar-model-chip--error={providerCheckStatus === 'error'}
        class:sidebar-model-chip--checking={providerCheckStatus === 'checking'}
        onclick={onCheckProvider}
        title="Click to verify connection"
        aria-label="Model: {activeModelLabel}. Status: {providerCheckStatus}. Click to verify."
      >
        <span
          class="smc-dot"
          class:smc-dot--ok={providerCheckStatus === 'ok'}
          class:smc-dot--error={providerCheckStatus === 'error'}
          class:smc-dot--checking={providerCheckStatus === 'checking'}
          aria-hidden="true"
        ></span>
        <span class="smc-label">{activeModelLabel}</span>
        <svg class="smc-icon" class:smc-icon--spin={providerCheckStatus === 'checking'}
          viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5"
          width="11" height="11" aria-hidden="true">
          <path d="M12 7A5 5 0 1 1 7 2" stroke-linecap="round"/>
          <path d="M7 2l2-2M7 2l2 2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </button>
    </div>
  {/if}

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
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.12), transparent 22%),
      var(--ms-glass-sidebar, rgba(248, 245, 239, 0.82));
    backdrop-filter: var(--ms-glass-blur, blur(10px));
    -webkit-backdrop-filter: var(--ms-glass-blur, blur(10px));
    border-right: 1px solid var(--ms-border-soft, rgba(90, 72, 58, 0.14));
    overflow: hidden;
    flex-shrink: 0;
    isolation: isolate;
    box-shadow: inset -1px 0 0 rgba(255, 255, 255, 0.22);
  }

  .sidebar-brand {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 18px 16px 16px;
    border-bottom: 1px solid var(--ms-border-soft, rgba(90, 72, 58, 0.14));
    flex-shrink: 0;
  }

  .sidebar-brand-icon {
    width: 36px;
    height: 36px;
    border-radius: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--ms-orange-gradient, linear-gradient(135deg, #F26522, #C2410C));
    box-shadow:
      0 14px 24px rgba(242, 101, 34, 0.20),
      inset 0 1px 0 rgba(255, 255, 255, 0.24);
    flex-shrink: 0;
  }

  .sidebar-brand-info {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .sidebar-brand-name {
    font-size: 14px;
    font-weight: 700;
    color: var(--ms-text-title, #16151b);
    letter-spacing: var(--ms-tracking-tight, -0.02em);
    line-height: 1.2;
  }

  .sidebar-brand-sub {
    font-size: 10px;
    color: var(--ms-text-meta, #8c8896);
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.09em;
  }

  .sidebar-brand-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--ms-success, #16924f);
    box-shadow: 0 0 0 2px rgba(34, 197, 94, 0.2);
    animation: ms-pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
    flex-shrink: 0;
  }

  .sidebar-section {
    flex-shrink: 0;
  }

  .sidebar-section-label {
    display: block;
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--ms-text-meta, #8c8896);
    padding: 12px 16px 6px;
  }

  .sidebar-nav {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 0 8px 8px;
  }

  .sidebar-nav-item {
    display: flex;
    align-items: center;
    gap: 9px;
    padding: 9px 12px;
    border: none;
    background: transparent;
    color: var(--ms-text-label, #5c5966);
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    border-radius: 12px;
    width: 100%;
    text-align: left;
    transition:
      background var(--ms-transition),
      color var(--ms-transition),
      box-shadow var(--ms-transition),
      transform var(--ms-transition);
    position: relative;
  }

  .sidebar-nav-item::before {
    content: '';
    position: absolute;
    left: 6px;
    top: 50%;
    transform: translateY(-50%);
    width: 3px;
    height: 0;
    background: var(--ms-accent-warm, #f26522);
    border-radius: 999px;
    transition: height var(--ms-transition);
  }

  .sidebar-nav-item:hover {
    background: var(--ms-sidebar-hover-bg, rgba(255, 255, 255, 0.42));
    color: var(--ms-text-title, #16151b);
  }

  .sidebar-nav-item--active {
    background:
      linear-gradient(180deg, var(--ms-sidebar-active-top, rgba(255, 255, 255, 0.16)), transparent 56%),
      var(--ms-sidebar-active-fill, rgba(242, 101, 34, 0.10));
    color: var(--ms-accent-warm, #f26522);
    box-shadow: var(--ms-sidebar-active-shadow, inset 0 1px 0 rgba(255, 255, 255, 0.30), 0 8px 20px rgba(242, 101, 34, 0.08));
  }

  .sidebar-nav-item--active::before {
    height: 58%;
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

  .sidebar-chat-header {
    padding: 10px 12px 12px;
    border-bottom: 1px solid var(--ms-border-soft, rgba(90, 72, 58, 0.14));
    flex-shrink: 0;
  }

  .sidebar-new-chat {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    padding: 10px 14px;
    background: var(--ms-orange-gradient, linear-gradient(135deg, #F26522, #C2410C));
    color: #fff;
    border: none;
    border-radius: 13px;
    font-size: 12.5px;
    font-weight: 700;
    cursor: pointer;
    box-shadow:
      0 14px 24px rgba(242, 101, 34, 0.20),
      inset 0 1px 0 rgba(255, 255, 255, 0.20);
    transition:
      box-shadow var(--ms-transition),
      transform var(--ms-transition),
      filter var(--ms-transition);
  }

  .sidebar-new-chat:hover {
    box-shadow: 0 18px 28px rgba(242, 101, 34, 0.24);
    transform: translateY(-1px);
    filter: saturate(1.04);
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

  .sidebar-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    padding: 34px 18px;
    font-size: 12px;
    color: var(--ms-text-meta, #8c8896);
    text-align: center;
  }

  .sidebar-empty-icon {
    color: var(--ms-text-meta, #8c8896);
    margin-bottom: 2px;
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

  .sidebar-session-list {
    flex: 1;
    overflow-y: auto;
    list-style: none;
    margin: 0;
    padding: 10px 10px 14px;
  }

  .ssi {
    display: block;
  }

  .ssi + .ssi {
    margin-top: 6px;
  }

  .ssi-row {
    position: relative;
    display: flex;
    align-items: center;
    gap: 9px;
    padding: 10px 8px 10px 14px;
    border-radius: 16px;
    border: 1px solid transparent;
    transition:
      background var(--ms-transition),
      border-color var(--ms-transition),
      box-shadow var(--ms-transition),
      transform var(--ms-transition);
  }

  .ssi-row:hover {
    background: var(--ms-sidebar-hover-bg, rgba(255, 255, 255, 0.42));
    border-color: var(--ms-sidebar-hover-border, rgba(255, 255, 255, 0.22));
  }

  .ssi-row--active {
    background:
      linear-gradient(180deg, var(--ms-sidebar-active-top, rgba(255, 255, 255, 0.18)), transparent 56%),
      var(--ms-sidebar-active-fill, rgba(242, 101, 34, 0.10));
    border-color: var(--ms-sidebar-active-border, rgba(242, 101, 34, 0.18));
    box-shadow: var(--ms-sidebar-active-shadow, inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 12px 24px rgba(242, 101, 34, 0.08));
  }

  .ssi-row--active::before {
    content: '';
    position: absolute;
    left: 6px;
    top: 12px;
    bottom: 12px;
    width: 3px;
    border-radius: 999px;
    background: var(--ms-accent-warm, #f26522);
  }

  .ssi-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    flex-shrink: 0;
    background: rgba(126, 115, 103, 0.32);
    transition: background var(--ms-transition);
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
    gap: 4px;
    padding: 0;
  }

  .ssi-title {
    font-size: 12.5px;
    font-weight: 600;
    color: var(--ms-text-body, #2a2931);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    display: block;
    letter-spacing: -0.01em;
  }

  .ssi-row--active .ssi-title {
    color: var(--ms-accent-warm-deep, #c95114);
    font-weight: 700;
  }

  .ssi-meta {
    font-size: 10.5px;
    color: var(--ms-text-meta, #8c8896);
    letter-spacing: 0.01em;
  }

  .ssi-rename-input {
    width: 100%;
    font-size: 12px;
    font-weight: 600;
    border: 1px solid var(--ms-orange-border, rgba(242,101,34,0.4));
    border-radius: 8px;
    padding: 5px 8px;
    background: rgba(255, 255, 255, 0.72);
    color: var(--ms-text-title, #16151b);
    outline: none;
  }

  .ssi-actions {
    display: flex;
    align-items: center;
    gap: 4px;
    opacity: 0;
    transform: translateX(4px);
    transition:
      opacity var(--ms-transition),
      transform var(--ms-transition);
    flex-shrink: 0;
  }

  .ssi-row:hover .ssi-actions,
  .ssi-row:focus-within .ssi-actions {
    opacity: 1;
    transform: translateX(0);
  }

  .ssi-action {
    width: 26px;
    height: 26px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(255, 255, 255, 0.26);
    border: 1px solid transparent;
    cursor: pointer;
    border-radius: 9px;
    color: var(--ms-text-meta, #8c8896);
    transition:
      color var(--ms-transition),
      background var(--ms-transition),
      border-color var(--ms-transition),
      transform var(--ms-transition);
  }

  .ssi-action:hover {
    background: rgba(255, 255, 255, 0.56);
    border-color: var(--ms-border-soft, rgba(90, 72, 58, 0.14));
    color: var(--ms-text-title, #16151b);
    transform: translateY(-1px);
  }

  .ssi-action--star:hover,
  .ssi-action--star.ssi-action--on {
    color: var(--ms-accent-warm, #f26522);
  }

  .ssi-action--delete:hover {
    color: var(--ms-danger, #d93636);
  }

  /* ── Model chip ─────────────────────────────────────────────────────────── */
  .sidebar-model-row {
    padding: 6px 12px 8px;
    border-bottom: 1px solid var(--ms-border-soft, rgba(90, 72, 58, 0.14));
    flex-shrink: 0;
  }

  .sidebar-model-chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 10px 5px 8px;
    background: rgba(255, 255, 255, 0.38);
    border: 1px solid var(--ms-border-soft, rgba(90, 72, 58, 0.14));
    border-radius: 999px;
    cursor: pointer;
    font-size: 11.5px;
    font-weight: 600;
    color: var(--ms-text-label, #5c5966);
    transition:
      background var(--ms-transition),
      border-color var(--ms-transition),
      color var(--ms-transition);
    max-width: 100%;
  }

  .sidebar-model-chip:hover {
    background: rgba(255, 255, 255, 0.62);
    border-color: var(--ms-border-mid, rgba(90, 72, 58, 0.24));
    color: var(--ms-text-title, #16151b);
  }

  .sidebar-model-chip--ok {
    border-color: rgba(22, 146, 79, 0.28);
    background: rgba(22, 146, 79, 0.06);
    color: var(--ms-text-body, #2a2931);
  }

  .sidebar-model-chip--error {
    border-color: rgba(217, 54, 54, 0.28);
    background: rgba(217, 54, 54, 0.06);
    color: var(--ms-danger, #d93636);
  }

  .sidebar-model-chip:focus-visible {
    outline: 2px solid var(--ms-orange, #F26522);
    outline-offset: 2px;
  }

  .smc-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    flex-shrink: 0;
    background: rgba(126, 115, 103, 0.40);
    transition: background var(--ms-transition);
  }

  .smc-dot--ok {
    background: var(--ms-success, #16924f);
    box-shadow: 0 0 0 2px rgba(22, 146, 79, 0.18);
    animation: ms-pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
  }

  .smc-dot--error {
    background: var(--ms-danger, #d93636);
  }

  .smc-dot--checking {
    background: var(--ms-accent-warm, #f26522);
    animation: ms-pulse 1s ease-in-out infinite;
  }

  .smc-label {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    letter-spacing: -0.01em;
  }

  .smc-icon {
    flex-shrink: 0;
    opacity: 0.5;
    transition: opacity var(--ms-transition), transform 0.3s ease;
  }

  .smc-icon--spin {
    opacity: 0.8;
    animation: smc-spin 0.8s linear infinite;
  }

  @keyframes smc-spin {
    to { transform: rotate(360deg); }
  }

  @media (max-width: 920px) {
    .sidebar {
      width: 244px;
    }

    .sidebar-brand {
      padding-inline: 14px;
    }

    .sidebar-session-list {
      padding-inline: 8px;
    }

    .ssi-row {
      padding-left: 12px;
      gap: 8px;
    }
  }
</style>
