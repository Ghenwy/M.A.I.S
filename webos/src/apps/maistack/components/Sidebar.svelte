<script lang="ts">
  import type { SessionMeta } from '../domain/sessions/SessionManager';
  import type { EventBus } from '../../../ipc/types';
  import FileTree from './FileTree.svelte';
  import SessionList from './SessionList.svelte';
  import ProviderHealthCheck from './ProviderHealthCheck.svelte';
  import ProjectHealthPanel from './ProjectHealthPanel.svelte';
  import PipelinePanel from './PipelinePanel.svelte';
  import './sidebar.css';

  type SidebarTab = 'chat' | 'files' | 'health' | 'pipeline';

  interface Props {
    sessions: SessionMeta[];
    activeSessionId: string | null;
    onNewChat: () => void;
    sessionLoading?: boolean;
    onLoadSession: (sessionId: string) => void;
    onRenameSession?: (sessionId: string, newTitle: string) => void;
    onToggleFavorite?: (sessionId: string) => void;
    onDeleteSession?: (sessionId: string) => void;
    onOpenFile?: (path: string) => void;
    fsRootPath?: string;
    bus?: EventBus;
    activeModelLabel?: string;
    providerCheckStatus?: 'idle' | 'checking' | 'ok' | 'error';
    onCheckProvider?: () => void;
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
    onOpenFile,
    fsRootPath = '/',
    bus,
    activeModelLabel,
    providerCheckStatus,
    onCheckProvider,
  }: Props = $props();

  let activeTab = $state<SidebarTab>('chat');
</script>

<aside class="sidebar" aria-label="Sidebar">
  <!-- Brand header -- MaiStack identity -->
  <div class="sidebar-brand">
    <div class="sidebar-brand-icon" aria-hidden="true">
      <svg viewBox="0 0 20 20" fill="none" width="18" height="18">
        <defs>
          <linearGradient
            id="mais-brand-grad"
            x1="0"
            y1="0"
            x2="20"
            y2="20"
            gradientUnits="userSpaceOnUse"
          >
            <stop stop-color="#F4783A" />
            <stop offset="0.55" stop-color="#F26522" />
            <stop offset="1" stop-color="#B83A0A" />
          </linearGradient>
        </defs>
        <!-- Hexagonal MAIS+ shape -->
        <path d="M10 1.2L17.8 5.6V14.4L10 18.8L2.2 14.4V5.6L10 1.2Z" fill="url(#mais-brand-grad)" />
        <!-- Inner hex ring -->
        <path
          d="M10 4L15.2 7V13L10 16L4.8 13V7L10 4Z"
          fill="none"
          stroke="rgba(255,255,255,0.25)"
          stroke-width="0.6"
        />
        <!-- Stylized M monogram -->
        <path
          d="M5.8 13V8L8.5 11.2L10 9.5L11.5 11.2L14.2 8V13"
          stroke="white"
          stroke-width="1.6"
          stroke-linecap="round"
          stroke-linejoin="round"
          fill="none"
        />
        <!-- MAIS+ superscript dot -->
        <circle cx="15.5" cy="5" r="1" fill="white" opacity="0.85" />
      </svg>
    </div>
    <div class="sidebar-brand-info">
      <span class="sidebar-brand-name">MaiStack</span>
      <span class="sidebar-brand-sub">AI Development</span>
    </div>
    <div class="sidebar-brand-dot" aria-label="Connected" title="Provider connected"></div>
  </div>

  <!-- Model chip -->
  <ProviderHealthCheck
    {activeModelLabel}
    providerCheckStatus={providerCheckStatus}
    onCheckProvider={onCheckProvider}
  />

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
        <svg
          class="sidebar-nav-icon"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          aria-hidden="true"
        >
          <path d="M14 10.67A2 2 0 0 1 12 12H4l-2.67 2V3.33A2 2 0 0 1 3.33 1H12a2 2 0 0 1 2 2v7.67z" />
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
        <svg
          class="sidebar-nav-icon"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          aria-hidden="true"
        >
          <path d="M9.5 1.5H4a1.5 1.5 0 0 0-1.5 1.5v10A1.5 1.5 0 0 0 4 14.5h8a1.5 1.5 0 0 0 1.5-1.5V6.5L9.5 1.5z" />
          <path d="M9.5 1.5v5H14.5" />
        </svg>
        <span>Files</span>
      </button>
      <button
        class="sidebar-nav-item"
        class:sidebar-nav-item--active={activeTab === 'health'}
        role="tab"
        aria-selected={activeTab === 'health'}
        aria-controls="sidebar-panel-health"
        onclick={() => (activeTab = 'health')}
        title="Project Health"
      >
        <svg
          class="sidebar-nav-icon"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          aria-hidden="true"
        >
          <path d="M8 1C4.13 1 1 4.13 1 8s3.13 7 7 7 7-3.13 7-7-3.13-7-7-7z" />
          <path d="M10.5 6.5L7 10l-2-2" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        <span>Health</span>
      </button>
      <button
        class="sidebar-nav-item"
        class:sidebar-nav-item--active={activeTab === 'pipeline'}
        role="tab"
        aria-selected={activeTab === 'pipeline'}
        aria-controls="sidebar-panel-pipeline"
        onclick={() => (activeTab = 'pipeline')}
        title="Pipeline Builder"
      >
        <svg
          class="sidebar-nav-icon"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          aria-hidden="true"
        >
          <path d="M3 8h2.5l2-4 2 8 2-4H13" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        <span>Pipeline</span>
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
    <SessionList
      {sessions}
      {activeSessionId}
      {onNewChat}
      {sessionLoading}
      {onLoadSession}
      {onRenameSession}
      {onToggleFavorite}
      {onDeleteSession}
    />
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

  <!-- Health panel -->
  <div
    class="sidebar-panel"
    class:sidebar-panel--hidden={activeTab !== 'health'}
    id="sidebar-panel-health"
    role="tabpanel"
    aria-labelledby="sidebar-tab-health"
  >
    {#if activeTab === 'health'}
      <ProjectHealthPanel />
    {/if}
  </div>

  <!-- Pipeline panel -->
  <div
    class="sidebar-panel"
    class:sidebar-panel--hidden={activeTab !== 'pipeline'}
    id="sidebar-panel-pipeline"
    role="tabpanel"
    aria-labelledby="sidebar-tab-pipeline"
  >
    {#if activeTab === 'pipeline'}
      <PipelinePanel />
    {/if}
  </div>
</aside>
