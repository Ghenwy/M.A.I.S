<script lang="ts">
  // MaiStack: AI-first IDE chat app - SP-04: all providers + brandbook + a11y.
  // Layout: [Sidebar 250px] | [ChatPanel flex-1 + RunPanel collapsible] + [InputBar]
  // SP-04: ProviderFactory wires 5 providers, ProviderSettings slide-over, theme toggle.

  import { onMount, onDestroy } from 'svelte';
  import type { EventBus } from '../../ipc/types';
  import { SettingsService } from '../../services/SettingsService';
  import { ChatEngine } from './domain/chat/ChatEngine';
  import { SessionManager } from './domain/sessions/SessionManager';
  import type { SessionMeta } from './domain/sessions/SessionManager';
  import type { Message } from './domain/chat/Message';
  import { randomUUID } from './utils/uuid';
  import { RunLauncher } from './domain/run/RunLauncher';
  import type { RunProcess } from './domain/run/RunLauncher';
  import { createProvider, defaultProviderConfig } from './providers/ProviderFactory';
  import type { ProviderConfig } from './providers/ProviderFactory';
  import ChatPanel from './components/ChatPanel.svelte';
  import InputBar from './components/InputBar.svelte';
  import Sidebar from './components/Sidebar.svelte';
  import RunPanel from './components/RunPanel.svelte';
  import SessionBrowser from './components/SessionBrowser.svelte';
  import ProviderSettings from './components/ProviderSettings.svelte';
  import './maistack.css';

  interface Props {
    bus: EventBus;
    windowId?: string;
  }

  const { bus, windowId }: Props = $props();

  type ThemeMode = 'light' | 'dark';

  // ── Theme sync ──────────────────────────────────────────────────────────────
  let theme = $state<ThemeMode>((SettingsService.getSync('theme') as ThemeMode | null) ?? 'light');

  const unsubTheme = bus.on('theme:change', (ev: { mode: ThemeMode }) => {
    theme = ev.mode;
  });

  // ── Provider + Engine ───────────────────────────────────────────────────────
  // MAIS project root is served from the express server cwd.
  const MAIS_ROOT =
    (window as unknown as { WEBOS_ROOT?: string }).WEBOS_ROOT ??
    '/home/eco-user/projects/M.A.I.S';

  // Provider config — load from SettingsService, merging with defaults so that
  // newly added provider keys are always present even in persisted configs.
  function loadProviderConfig(): ProviderConfig {
    const stored = SettingsService.getSync('maistack.providerConfig') as ProviderConfig | null;
    const defaults = defaultProviderConfig();
    if (!stored) return defaults;
    return { ...defaults, ...stored, providers: { ...defaults.providers, ...stored.providers } };
  }
  let providerConfig = $state<ProviderConfig>(loadProviderConfig());

  let provider = $derived(createProvider(providerConfig));
  let engine = $derived(new ChatEngine(provider));

  const sessionMgr = new SessionManager(MAIS_ROOT);
  const runLauncher = new RunLauncher();

  // ── State ────────────────────────────────────────────────────────────────────
  let messages = $state<Message[]>([]);
  let sessions = $state<SessionMeta[]>([]);
  let activeSessionId = $state<string | null>(null);
  let streamingMessageId = $state<string | null>(null);
  let chatError = $state<string | null>(null);
  let loadingSession = $state(false);

  // SP-03: Run panel + Session browser
  let runPanelVisible = $state(false);
  let runProcesses = $state<RunProcess[]>([]);
  let sessionBrowserVisible = $state(false);

  // SP-04: Provider settings + dark/light toggle
  let providerSettingsOpen = $state(false);

  // Model chip: label + verification status
  type CheckStatus = 'idle' | 'checking' | 'ok' | 'error';
  let providerCheckStatus = $state<CheckStatus>('idle');

  const PROVIDER_MODEL_LABELS: Record<string, string> = {
    'claude-cli': 'Claude CLI',
    anthropic: 'Anthropic',
    'openai-compat': 'OpenAI Compat',
    glm: 'Z.AI Direct',
    openrouter: 'OpenRouter',
    'zai-claude-cli': 'Z.AI GLM',
  };

  const activeModelLabel = $derived.by(() => {
    const pid = providerConfig.activeProvider;
    const p = providerConfig.providers[pid];
    const base = PROVIDER_MODEL_LABELS[pid] ?? pid;
    const model = ('model' in p && p.model) ? p.model : '';
    return model ? model : base;
  });

  async function handleCheckProvider(): Promise<void> {
    if (providerCheckStatus === 'checking') return;
    providerCheckStatus = 'checking';
    try {
      const result = await provider.healthCheck();
      providerCheckStatus = result.ok ? 'ok' : 'error';
    } catch {
      providerCheckStatus = 'error';
    }
  }

  // Refresh run processes list reactively (polling RunLauncher state)
  $effect(() => {
    if (!runPanelVisible) return;
    const interval = setInterval(() => {
      runProcesses = runLauncher.getProcesses();
    }, 500);
    return () => clearInterval(interval);
  });

  // ── Chat engine event handling ───────────────────────────────────────────────
  // Use $effect so the subscription is re-established whenever the derived engine changes
  // (i.e., when the active provider is switched in ProviderSettings).
  $effect(() => {
    const unsubEngine = engine.onEvent((event) => {
      if (event.type === 'message:start' && event.message) {
        messages = [...messages, event.message];
        streamingMessageId = event.message.id;
        chatError = null;
      } else if (event.type === 'message:update' && event.message) {
        messages = messages.some((m) => m.id === event.message!.id)
          ? messages.map((m) => (m.id === event.message!.id ? event.message! : m))
          : [...messages, event.message];
      } else if (event.type === 'message:done' && event.message) {
        messages = messages.some((m) => m.id === event.message!.id)
          ? messages.map((m) => (m.id === event.message!.id ? event.message! : m))
          : [...messages, event.message];
        streamingMessageId = null;
        if (activeSessionId) {
          sessionMgr.saveMessage(activeSessionId, event.message).catch((e) => console.warn('[MaiStack]', e));
          // Persist Claude CLI session ID for future --resume
          if (event.sessionId) {
            const idx = sessions.findIndex((s) => s.id === activeSessionId);
            if (idx !== -1 && !sessions[idx].claudeSessionId) {
              sessions = sessions.map((s, i) =>
                i === idx ? { ...s, claudeSessionId: event.sessionId } : s,
              );
              sessionMgr.updateMeta(activeSessionId, { claudeSessionId: event.sessionId }).catch((e) => console.warn('[MaiStack]', e));
            }
          }
        }
      } else if (event.type === 'message:error') {
        streamingMessageId = null;
        chatError = event.error ?? 'An error occurred';
      }
    });
    return () => {
      unsubEngine();
    };
  });

  // ── Session management ───────────────────────────────────────────────────────
  async function ensureSession(): Promise<string> {
    if (activeSessionId) return activeSessionId;
    const meta = await sessionMgr.createSession(provider.id);
    sessions = [meta, ...sessions];
    activeSessionId = meta.id;
    return meta.id;
  }

  async function handleNewChat() {
    if (loadingSession) return;
    // Stop any ongoing stream
    if (streamingMessageId && activeSessionId) {
      engine.cancelMessage(activeSessionId);
    }
    loadingSession = true;
    try {
      const meta = await sessionMgr.createSession(provider.id);
      sessions = [meta, ...sessions];
      activeSessionId = meta.id;
      messages = [];
      chatError = null;
      streamingMessageId = null;
      engine.clearHistory(meta.id);
    } catch {
      chatError = 'Failed to create new chat session';
    } finally {
      loadingSession = false;
    }
  }

  async function handleLoadSession(sessionId: string) {
    if (loadingSession || sessionId === activeSessionId) return;
    if (streamingMessageId && activeSessionId) {
      engine.cancelMessage(activeSessionId);
      streamingMessageId = null;
    }
    loadingSession = true;
    chatError = null;
    try {
      const session = await sessionMgr.loadSession(sessionId);
      if (session) {
        activeSessionId = session.id;
        messages = [...session.messages];
        engine.replaceHistory(sessionId, session.messages);
      }
    } catch {
      chatError = 'Failed to load session';
    } finally {
      loadingSession = false;
    }
  }

  // ── Session rename + favorite ─────────────────────────────────────────────────
  async function handleRenameSession(sessionId: string, newTitle: string): Promise<void> {
    const title = newTitle.trim();
    if (!title) return;
    sessions = sessions.map((s) => s.id === sessionId ? { ...s, title } : s);
    sessionMgr.updateMeta(sessionId, { title }).catch((e) =>
      console.warn('[MaiStack] rename failed:', e)
    );
  }

  async function handleToggleFavorite(sessionId: string): Promise<void> {
    const idx = sessions.findIndex((s) => s.id === sessionId);
    if (idx === -1) return;
    const newFav = !(sessions[idx].favorite ?? false);
    const updated = sessions.map((s) => s.id === sessionId ? { ...s, favorite: newFav } : s);
    updated.sort((a, b) => {
      const aF = a.favorite ?? false, bF = b.favorite ?? false;
      if (aF !== bF) return aF ? -1 : 1;
      return b.updatedAt - a.updatedAt;
    });
    sessions = updated;
    sessionMgr.updateMeta(sessionId, { favorite: newFav }).catch((e) =>
      console.warn('[MaiStack] favorite failed:', e)
    );
  }

  // ── Send message ──────────────────────────────────────────────────────────────
  async function handleSend(text: string) {
    if (isStreaming) return;  // guard: block concurrent sends
    chatError = null;
    let convId: string;
    try {
      convId = await ensureSession();
    } catch {
      chatError = 'Could not start session';
      return;
    }

    // Append user message to UI immediately (optimistic)
    const userMsg: Message = {
      id: randomUUID(),
      role: 'user',
      content: text,
      timestamp: Date.now(),
      conversationId: convId,
    };
    messages = [...messages, userMsg];

    // Persist user message
    sessionMgr.saveMessage(convId, userMsg).catch((e) => console.warn('[MaiStack]', e));

    // Update session title from first user message
    if (sessions.length > 0) {
      const sessionIdx = sessions.findIndex((s) => s.id === convId);
      if (sessionIdx !== -1 && sessions[sessionIdx].messageCount === 0) {
        const titlePreview = text.slice(0, 60) + (text.length > 60 ? '...' : '');
        sessions = sessions.map((s, i) =>
          i === sessionIdx ? { ...s, title: titlePreview, messageCount: s.messageCount + 1 } : s,
        );
      }
    }

    // Pass resumeId if the active session has a claudeSessionId from a prior exchange
    const activeMeta = sessions.find((s) => s.id === convId);
    const sendOpts = activeMeta?.claudeSessionId ? { resumeId: activeMeta.claudeSessionId } : undefined;

    try {
      await engine.sendMessage(text, convId, sendOpts);
    } catch {
      // Error already emitted via message:error event
    }
  }

  // ── Provider settings ─────────────────────────────────────────────────────────
  async function handleSaveProviderConfig(newConfig: ProviderConfig): Promise<void> {
    // Cancel any active stream before switching provider.
    if (activeSessionId) {
      engine.cancelMessage(activeSessionId);
      streamingMessageId = null;
    }

    const prev = providerConfig.activeProvider;
    const next = newConfig.activeProvider;

    // Patch settings.local.json when switching to/from Z.AI Claude Code GLM.
    if (next === 'zai-claude-cli' && prev !== 'zai-claude-cli') {
      await fetch('/api/zai/patch-cli-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'glm', apiKey: newConfig.providers['zai-claude-cli'].apiKey }),
      }).catch((e: unknown) => { console.warn('[ZaiCLI] patch failed:', e); });
    } else if (prev === 'zai-claude-cli' && next !== 'zai-claude-cli') {
      await fetch('/api/zai/patch-cli-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'restore' }),
      }).catch((e: unknown) => { console.warn('[ZaiCLI] restore failed:', e); });
    }

    providerConfig = newConfig;
    SettingsService.set('maistack.providerConfig', newConfig as unknown as string);
  }

  const activeProviderLabel = $derived(provider.name);

  // ── Theme toggle ──────────────────────────────────────────────────────────────
  function handleThemeToggle(): void {
    const next: ThemeMode = theme === 'light' ? 'dark' : 'light';
    theme = next;
    // Sync to WebOS theme system so other components stay consistent.
    bus.emit('theme:change', { mode: next });
    SettingsService.set('theme', next);
  }

  // ── Stop streaming ────────────────────────────────────────────────────────────
  function handleStop() {
    if (activeSessionId) {
      engine.cancelMessage(activeSessionId);
    }
    streamingMessageId = null;
  }

  // ── Run panel controls ────────────────────────────────────────────────────────
  function handleKillProcess(processId: string): void {
    runLauncher.kill(processId);
    runProcesses = runLauncher.getProcesses();
  }

  function handleClearCompleted(): void {
    runLauncher.clearCompleted();
    runProcesses = runLauncher.getProcesses();
  }

  // ── Session browser controls ──────────────────────────────────────────────────
  async function handleDeleteSession(sessionId: string): Promise<void> {
    try {
      await sessionMgr.deleteSession(sessionId);
      sessions = sessions.filter((s) => s.id !== sessionId);
      if (activeSessionId === sessionId) {
        activeSessionId = null;
        messages = [];
        engine.clearHistory(sessionId);
      }
    } catch {
      // best-effort
    }
  }

  // ── Open Git window ───────────────────────────────────────────────────────────
  function handleOpenGit(): void {
    bus.emit('app:launch', { appId: 'maistack-git' });
  }

  // ── Handle file open from file tree ──────────────────────────────────────────
  function handleOpenFile(path: string) {
    bus.emit('app:launch', { appId: 'text-editor', filePath: path });
  }

  // ── Lifecycle ─────────────────────────────────────────────────────────────────
  onMount(async () => {
    try {
      sessions = await sessionMgr.listSessions();
    } catch {
      sessions = [];
    }
  });

  onDestroy(() => {
    unsubTheme();
    // unsubEngine is managed by $effect above (auto-cleaned on destroy).
    if (activeSessionId) {
      engine.cancelMessage(activeSessionId);
    }
  });

  const isStreaming = $derived(streamingMessageId !== null);
</script>

<div
  class="maistack maistack-app"
  class:dark={theme === 'dark'}
  data-window-id={windowId}
  role="application"
  aria-label="MaiStack IDE"
>
  <Sidebar
    {sessions}
    {activeSessionId}
    {loadingSession}
    onNewChat={handleNewChat}
    onLoadSession={handleLoadSession}
    onRenameSession={handleRenameSession}
    onToggleFavorite={handleToggleFavorite}
    onDeleteSession={handleDeleteSession}
    onOpenFile={handleOpenFile}
    fsRootPath={MAIS_ROOT || '/'}
    {bus}
    {activeModelLabel}
    {providerCheckStatus}
    onCheckProvider={handleCheckProvider}
  />

  <div class="maistack-main">
    <!-- Toolbar -->
    <div class="maistack-toolbar">
      <button
        class="maistack-toolbar-btn"
        onclick={() => (sessionBrowserVisible = true)}
        aria-label="Browse all sessions"
        title="Browse sessions"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
        Sessions
      </button>
      <button
        class="maistack-toolbar-btn"
        onclick={handleOpenGit}
        aria-label="Open Git window"
        title="Open Git"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true"><circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M13 6h3a2 2 0 0 1 2 2v7"/><line x1="6" y1="9" x2="6" y2="21"/></svg>
        Git
      </button>
      <div class="maistack-toolbar-spacer"></div>

      <!-- Active provider button — opens ProviderSettings -->
      <button
        class="maistack-toolbar-btn maistack-toolbar-btn--provider"
        onclick={() => (providerSettingsOpen = true)}
        aria-label="Configure AI provider: {activeProviderLabel}"
        title="Configure AI provider"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.07 4.93l-1.41 1.41M4.93 4.93l1.41 1.41M12 2v2M12 20v2M4.93 19.07l1.41-1.41M19.07 19.07l-1.41-1.41M2 12h2M20 12h2"/></svg>
        {activeProviderLabel}
      </button>

      <!-- Dark/light theme toggle -->
      <button
        class="maistack-toolbar-btn"
        onclick={handleThemeToggle}
        aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        aria-pressed={theme === 'dark'}
        title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
      >
        {#if theme === 'dark'}
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
        {:else}
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
        {/if}
      </button>

      <button
        class="maistack-toolbar-btn"
        class:maistack-toolbar-btn--active={runPanelVisible}
        onclick={() => (runPanelVisible = !runPanelVisible)}
        aria-label="Toggle run panel"
        aria-pressed={runPanelVisible}
        title="Toggle run panel"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true"><polygon points="5 3 19 12 5 21 5 3"/></svg>
        Run
        {#if runProcesses.some((p) => p.status === 'running')}
          <span class="maistack-toolbar-badge" aria-label="Processes running"></span>
        {/if}
      </button>
    </div>

    <div class="maistack-body">
      {#key activeSessionId ?? 'empty-session'}
        <ChatPanel
          {messages}
          {streamingMessageId}
          error={chatError}
        />
      {/key}
      <InputBar
        onSend={handleSend}
        onStop={handleStop}
        disabled={loadingSession}
        streaming={isStreaming}
      />
    </div>

    <!-- Collapsible Run panel -->
    {#if runPanelVisible}
      <div class="maistack-run-panel">
        <RunPanel
          processes={runProcesses}
          onKill={handleKillProcess}
          onClearCompleted={handleClearCompleted}
        />
      </div>
    {/if}
  </div>

  <!-- Session browser modal -->
  {#if sessionBrowserVisible}
    <SessionBrowser
      {sessions}
      {activeSessionId}
      onLoadSession={handleLoadSession}
      onDeleteSession={handleDeleteSession}
      onRenameSession={handleRenameSession}
      onToggleFavorite={handleToggleFavorite}
      onClose={() => (sessionBrowserVisible = false)}
    />
  {/if}

  <!-- Provider settings slide-over -->
  <ProviderSettings
    open={providerSettingsOpen}
    currentProvider={providerConfig.activeProvider}
    initialConfig={providerConfig}
    onClose={() => (providerSettingsOpen = false)}
    onSave={handleSaveProviderConfig}
  />
</div>

<style>
  .maistack {
    display: flex;
    flex-direction: row;
    width: 100%;
    height: 100%;
    background: var(--ms-bg, #F9FAFB);
    color: var(--ms-text, #18181B);
    font-family: var(--ms-font-ui, system-ui, sans-serif);
    overflow: hidden;
    font-size: 13px;
    position: relative;
  }

  /* Dark mode inherits from WebOS CSS vars toggled by theme:change via SettingsService.
     --ms-* tokens swap automatically via .maistack-app.dark in maistack.css */

  .maistack-main {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    min-width: 0;
  }

  /* Toolbar */
  .maistack-toolbar {
    display: flex;
    align-items: center;
    gap: 3px;
    padding: 5px 10px;
    border-bottom: 1px solid var(--ms-border, #E4E4E7);
    background: var(--ms-surface, #fff);
    flex-shrink: 0;
    box-shadow: 0 1px 0 var(--ms-border, #E4E4E7);
  }

  .maistack-toolbar-spacer { flex: 1; }

  .maistack-toolbar-btn {
    display: flex;
    align-items: center;
    gap: 5px;
    padding: 4px 9px;
    background: transparent;
    border: 1px solid transparent;
    border-radius: 6px;
    color: var(--ms-text-secondary, #71717A);
    font-size: 11.5px;
    font-weight: 500;
    cursor: pointer;
    transition: background var(--ms-transition), color var(--ms-transition), border-color var(--ms-transition);
    white-space: nowrap;
    position: relative;
  }

  .maistack-toolbar-btn:hover {
    background: var(--ms-surface-alt, #F4F4F5);
    color: var(--ms-text, #18181B);
    border-color: var(--ms-border, #E4E4E7);
  }

  .maistack-toolbar-btn--active {
    background: var(--ms-orange-dim, rgba(242, 101, 34, 0.10));
    color: var(--ms-orange, #F26522);
    border-color: var(--ms-orange-border, rgba(242, 101, 34, 0.25));
  }

  .maistack-toolbar-btn--provider {
    border-color: var(--ms-border, #E4E4E7);
    background: var(--ms-surface-alt, #F4F4F5);
    font-weight: 600;
    color: var(--ms-text, #18181B);
  }

  .maistack-toolbar-btn--provider:hover {
    border-color: var(--ms-orange-border, rgba(242, 101, 34, 0.25));
    color: var(--ms-orange, #F26522);
  }

  .maistack-toolbar-btn:focus-visible {
    outline: 2px solid var(--ms-orange, #F26522);
    outline-offset: 1px;
  }

  .maistack-toolbar-badge {
    position: absolute;
    top: 3px;
    right: 3px;
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: var(--ms-badge-running, #3b82f6);
    animation: ms-pulse 1.2s ease-in-out infinite;
  }

  /* Body: chat + input */
  .maistack-body {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    min-height: 0;
  }

  /* Collapsible run panel */
  .maistack-run-panel {
    height: 200px;
    min-height: 140px;
    max-height: 320px;
    flex-shrink: 0;
    border-top: 1px solid var(--ms-border, #E4E4E7);
    overflow: hidden;
  }
</style>
