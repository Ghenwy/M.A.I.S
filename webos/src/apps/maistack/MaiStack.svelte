<script lang="ts">
  // MaiStack: AI-first IDE chat app - Hexagonal architecture refactoring
  // Layout: [Sidebar 250px] | [ChatPanel flex-1 + RunPanel collapsible] + [InputBar]
  // Domain: SessionOrchestrator, EngineEventProcessor | UI: MaiStackHeader

  import { onMount, onDestroy } from 'svelte';
  import type { EventBus } from '../../ipc/types';
  import { SettingsService } from '../../services/SettingsService';
  import { ChatEngine } from './domain/chat/ChatEngine';
  import { SessionManager } from './domain/sessions/SessionManager';
  import type { SessionMeta } from './domain/sessions/SessionManager';
  import { SessionOrchestrator } from './domain/sessions/SessionOrchestrator';
  import { EngineEventProcessor } from './domain/chat/EngineEventProcessor';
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
  import MaiStackHeader from './components/MaiStackHeader.svelte';
  import './maistack.css';
  import { ShellGitAdapter } from './providers/ShellGitAdapter';

  interface Props {
    bus: EventBus;
    windowId?: string;
  }

  const { bus, windowId }: Props = $props();

  type ThemeMode = 'light' | 'dark';

  // ── Theme sync ──────────────────────────────────────────────────────────────
  let theme = $state<ThemeMode>((SettingsService.getSync('theme') as ThemeMode | null) ?? 'light');

  $effect(() => {
    const unsubTheme = bus.on('theme:change', (ev: { mode: ThemeMode }) => {
      theme = ev.mode;
      // Apply DOM changes for MaiStack-internal dark mode styling
      document.documentElement.classList.toggle('dark', ev.mode === 'dark');
      document.documentElement.setAttribute('data-theme', ev.mode);
    });
    return unsubTheme;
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

  // ── Domain services ─────────────────────────────────────────────────────────
  const sessionMgr = new SessionManager(MAIS_ROOT);
  const runLauncher = new RunLauncher();

  // ── State ────────────────────────────────────────────────────────────────────
  let messages = $state<Message[]>([]);
  let sessions = $state<SessionMeta[]>([]);
  let activeSessionId = $state<string | null>(null);
  let streamingMessageId = $state<string | null>(null);
  let chatError = $state<string | null>(null);
  let loadingSession = $state(false);

  // Run panel + Session browser
  let runPanelVisible = $state(false);
  let runProcesses = $state<RunProcess[]>([]);
  let sessionBrowserVisible = $state(false);

  // Provider settings + theme
  let providerSettingsOpen = $state(false);

  // Model chip: label + verification status
  type CheckStatus = 'idle' | 'checking' | 'ok' | 'error';
  let providerCheckStatus = $state<CheckStatus>('idle');

  // ── Footer metrics state ────────────────────────────────────────────────────────────────────
  let gitBranch = $state<string>('');
  let tokenSpeed = $state<number | null>(null);
  let streamStartTime = $state<number>(0);

  // Derive engine from provider (must come after state declarations)
  let engine = $derived(new ChatEngine(provider));
  let sessionOrchestrator = $derived(new SessionOrchestrator({ sessionManager: sessionMgr, engine }));
  let eventProcessor = $derived(new EngineEventProcessor({ sessionManager: sessionMgr }));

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
      // Health check failed: mark error state (fallback to error status)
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

  // ── Chat engine event handling (via EngineEventProcessor) ─────────────────
  $effect(() => {
    // Use derived values inside effect
    const currentEngine = engine;
    const currentEventProcessor = eventProcessor;

    const unsubEngine = currentEngine.onEvent((event) => {
      const newState = currentEventProcessor.processEvent(
        event,
        { messages, streamingMessageId, chatError },
        activeSessionId,
        sessions
      );

      messages = newState.messages;
      streamingMessageId = newState.streamingMessageId;
      chatError = newState.chatError;

      // Track token speed during streaming
      if (event.type === 'message:start') {
        streamStartTime = Date.now();
        tokenSpeed = null;
      } else if (event.type === 'message:chunk' && event.chunk?.type === 'text' && streamStartTime > 0) {
        const elapsed = (Date.now() - streamStartTime) / 1000;
        if (elapsed > 0.5) {
          // Rough estimate: ~4 chars per token
          const totalChars = messages.reduce((sum: number, m) => {
            if (m.role === 'assistant') return sum + m.content.length;
            return sum;
          }, 0) + (event.chunk.text?.length || 0);
          const estimatedTokens = Math.round(totalChars / 4);
          tokenSpeed = Math.round(estimatedTokens / elapsed);
        }
      } else if (event.type === 'message:done') {
        tokenSpeed = null;
      }

      // Sync session state for ClaudeSessionId persistence
      if (event.type === 'message:done' && event.sessionId && activeSessionId) {
        const idx = sessions.findIndex((s) => s.id === activeSessionId);
        if (idx !== -1 && !sessions[idx].claudeSessionId) {
          sessions = sessions.map((s, i) =>
            i === idx ? { ...s, claudeSessionId: event.sessionId } : s
          );
        }
      }
    });
    return () => {
      unsubEngine();
    };
  });

  // ── Session management (via SessionOrchestrator) ───────────────────────────
  async function ensureSession(): Promise<string> {
    if (activeSessionId) return activeSessionId;
    const orchestrator = sessionOrchestrator;
    const result = await orchestrator.handleNewChat(
      { sessions, activeSessionId },
      provider.id,
      streamingMessageId
    );
    sessions = result.sessions;
    activeSessionId = result.activeSessionId;
    return result.activeSessionId!;
  }

  async function handleNewChat() {
    if (loadingSession) return;
    loadingSession = true;
    try {
      const orchestrator = sessionOrchestrator;
      const result = await orchestrator.handleNewChat(
        { sessions, activeSessionId },
        provider.id,
        activeSessionId
      );
      sessions = result.sessions;
      activeSessionId = result.activeSessionId;
      messages = [];
      chatError = null;
      streamingMessageId = null;
    } catch {
      // Session creation failed: surface error to user via UI state
      chatError = 'Failed to create new chat session';
    } finally {
      loadingSession = false;
    }
  }

  async function handleLoadSession(sessionId: string) {
    if (loadingSession) return;
    loadingSession = true;
    chatError = null;
    try {
      const orchestrator = sessionOrchestrator;
      const result = await orchestrator.handleLoadSession(
        { sessions, activeSessionId },
        sessionId,
        activeSessionId
      );
      if (result) {
        sessions = result.sessions;
        activeSessionId = result.activeSessionId;
        const session = await sessionMgr.loadSession(sessionId);
        if (session) {
          messages = [...session.messages];
        }
      }
    } catch {
      // Session load failed: surface error to user (fallback to error state)
      chatError = 'Failed to load session';
    } finally {
      loadingSession = false;
    }
  }

  // ── Session rename + favorite ─────────────────────────────────────────────────
  async function handleRenameSession(sessionId: string, newTitle: string): Promise<void> {
    const orchestrator = sessionOrchestrator;
    const result = await orchestrator.handleRenameSession(
      { sessions, activeSessionId },
      sessionId,
      newTitle
    );
    sessions = result.sessions;
  }

  async function handleToggleFavorite(sessionId: string): Promise<void> {
    const orchestrator = sessionOrchestrator;
    const result = await orchestrator.handleToggleFavorite(
      { sessions, activeSessionId },
      sessionId
    );
    sessions = result.sessions;
  }

  // ── Send message ──────────────────────────────────────────────────────────────
  async function handleSend(text: string) {
    if (isStreaming) return;
    const errorCleared = eventProcessor.clearError({ messages, streamingMessageId, chatError });
    chatError = errorCleared.chatError;

    let convId: string;
    try {
      convId = await ensureSession();
    } catch {
      // Session ensure failed: surface error and abort send
      const errorState = eventProcessor.setError({ messages, streamingMessageId, chatError }, 'Could not start session');
      chatError = errorState.chatError;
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
    const orchestrator = sessionOrchestrator;
    const sessionResult = await orchestrator.updateSessionTitleFromFirstMessage(
      { sessions, activeSessionId },
      convId,
      text
    );
    sessions = sessionResult.sessions;

    // Pass resumeId if the active session has a claudeSessionId from a prior exchange
    const activeMeta = sessions.find((s) => s.id === convId);
    const sendOpts = activeMeta?.claudeSessionId ? { resumeId: activeMeta.claudeSessionId } : undefined;

    try {
      await engine.sendMessage(text, convId, sendOpts);
    } catch {
      // Send error: ChatEngine emits message:error event, no handler needed here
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
      const orchestrator = sessionOrchestrator;
      const result = await orchestrator.handleDeleteSession(
        { sessions, activeSessionId },
        sessionId
      );
      sessions = result.sessions;
      activeSessionId = result.activeSessionId;
      if (activeSessionId === null) {
        messages = [];
      }
    } catch {
      // Delete failed: non-blocking, user can retry (best-effort cleanup)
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
      // Session list failed: start with empty list (graceful degradation)
      sessions = [];
    }
    // Fetch git branch for footer metrics
    try {
      const gitAdapter = new ShellGitAdapter(MAIS_ROOT);
      const status = await gitAdapter.status();
      gitBranch = status.branch;
    } catch {
      // Git unavailable: footer metrics omit branch (non-blocking)
    }
  });

  onDestroy(() => {
    // unsubTheme + unsubEngine are managed by $effect (auto-cleaned on destroy).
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
    <!-- Toolbar extracted to MaiStackHeader -->
    <MaiStackHeader
      runPanelVisible={runPanelVisible}
      runProcessCount={runProcesses.filter((p) => p.status === 'running').length}
      activeProviderLabel={activeProviderLabel}
      {theme}
      onOpenSessions={() => (sessionBrowserVisible = true)}
      onOpenGit={handleOpenGit}
      onOpenProviderSettings={() => (providerSettingsOpen = true)}
      onThemeToggle={handleThemeToggle}
      onToggleRunPanel={() => (runPanelVisible = !runPanelVisible)}
    />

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
        {gitBranch}
        {tokenSpeed}
        messageCount={messages.length}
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
