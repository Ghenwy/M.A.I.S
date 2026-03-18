<script lang="ts">
  // MaiStack: AI-first IDE chat app - Hexagonal architecture refactoring
  // Layout: [Sidebar 250px] | [ChatPanel flex-1 + RunPanel collapsible] + [InputBar]
  // Domain: SessionOrchestrator, EngineEventProcessor | UI: MaiStackHeader

  import { onMount, onDestroy } from 'svelte';
  import type { EventBus } from '../../ipc/types';
  import { SettingsService } from '../../services/SettingsService';
  import { ChatEngine } from './domain/chat/ChatEngine';
  import { SessionManager } from './domain/sessions/SessionManager';
  import { forkConversation } from './domain/chat/MessageEditor';
  import type { SessionMeta } from './domain/sessions/SessionManager';
  import { SessionOrchestrator } from './domain/sessions/SessionOrchestrator';
  import { EngineEventProcessor } from './domain/chat/EngineEventProcessor';
  import type { Message } from './domain/chat/Message';
  import { toMarkdown, toJSON, triggerDownload } from './domain/export/SessionExporter';
  import { RunLauncher } from './domain/run/RunLauncher';
  import type { RunProcess } from './domain/run/RunLauncher';
  import { createProvider } from './providers/ProviderFactory';
  import type { ProviderConfig } from './providers/ProviderFactory';
  import {
    type ThemeMode,
    type CheckStatus,
    loadProviderConfig,
    deriveActiveModelLabel,
    buildSendOptions,
    createUserMessage,
    patchZaiCliSettings,
  } from './domain/state/useMaiStackState';
  import {
    estimateConversationTokens,
    formatTokenCount,
    getContextLimit,
    preferRealTokens,
  } from './domain/state/useContextMetrics';
  import ChatPanel from './components/ChatPanel.svelte';
  import InputBar from './components/InputBar.svelte';
  import Sidebar from './components/Sidebar.svelte';
  import RunPanel from './components/RunPanel.svelte';
  import SessionBrowser from './components/SessionBrowser.svelte';
  import ProviderSettings from './components/ProviderSettings.svelte';
  import MaiStackHeader from './components/MaiStackHeader.svelte';
  import './maistack.css';
  import { ShellGitAdapter } from './providers/ShellGitAdapter';
  import {
    applySyntaxTheme,
    getSyntaxThemeId,
    type SyntaxThemeId,
  } from './domain/themes/SyntaxThemes';
  import { getDefaultMode, type PermissionModeId } from './domain/permissions/PermissionMode';

  interface Props {
    bus: EventBus;
    windowId?: string;
  }

  const { bus, windowId }: Props = $props();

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

  // ── Syntax theme ────────────────────────────────────────────────────────────
  let syntaxTheme = $state<SyntaxThemeId>(getSyntaxThemeId());

  // Ref to the maistack container element for scoped CSS var injection
  let maistackEl = $state<HTMLElement | null>(null);

  $effect(() => {
    if (maistackEl) {
      applySyntaxTheme(maistackEl, syntaxTheme);
    }
  });

  function handleSyntaxThemeChange(id: SyntaxThemeId): void {
    syntaxTheme = id;
    SettingsService.set('maistack.syntaxTheme', id);
  }

  // ── Provider + Engine ───────────────────────────────────────────────────────
  // MAIS project root is served from the express server cwd.
  const MAIS_ROOT =
    (window as unknown as { WEBOS_ROOT?: string }).WEBOS_ROOT ??
    '/home/eco-user/projects/M.A.I.S';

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

  // Permission mode — persisted via SettingsService, default = bypass (backward compat)
  let permissionMode = $state<PermissionModeId>(
    (SettingsService.getSync('maistack.permissionMode') as PermissionModeId) ?? getDefaultMode(),
  );

  function handlePermissionModeChange(mode: PermissionModeId): void {
    permissionMode = mode;
    SettingsService.set('maistack.permissionMode', mode);
  }

  let providerCheckStatus = $state<CheckStatus>('idle');

  // ── Footer metrics state ────────────────────────────────────────────────────────────────────
  let gitBranch = $state<string>('');
  let tokenSpeed = $state<number | null>(null);
  let streamStartTime = $state<number>(0);

  // Real token count from Claude CLI stream (null = no real data, use estimate)
  let realTokenCount = $state<number | null>(null);

  // Compact detection: set before engine.sendMessage(), cleared after notification is injected
  let compactPending = $state(false);
  let tokensBefore = $state(0);

  // Derive engine from provider (must come after state declarations)
  let engine = $derived(new ChatEngine(provider));
  let sessionOrchestrator = $derived(new SessionOrchestrator({ sessionManager: sessionMgr, engine }));
  let eventProcessor = $derived(new EngineEventProcessor({ sessionManager: sessionMgr }));

  const activeModelLabel = $derived(deriveActiveModelLabel(providerConfig));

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

      // Reset compact state on error
      if (event.type === 'message:error') {
        compactPending = false;
      }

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
        if (compactPending) {
          compactPending = false;
          const tokensAfter = realTokenCount ?? estimateConversationTokens(messages);
          const compactNotice: Message = {
            id: `compact-${Date.now()}`,
            role: 'assistant',
            content: `Context compacted: ${formatTokenCount(tokensBefore)} -> ${formatTokenCount(tokensAfter)} tokens`,
            timestamp: Date.now(),
            conversationId: activeSessionId ?? '',
            isCompactNotice: true,
            compactMeta: { tokensBefore, tokensAfter },
          };
          messages = [...messages, compactNotice];
        }
      } else if (event.type === 'message:usage' && event.usage) {
        // Real token count from CLI stream: sum input + output for context bar
        realTokenCount = event.usage.inputTokens + event.usage.outputTokens;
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
      realTokenCount = null;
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
        realTokenCount = null;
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

  // ── Edit message ──────────────────────────────────────────────────────────────
  function handleEditMessage(messageIndex: number, newContent: string): void {
    const forked = forkConversation(messages, messageIndex, newContent);
    messages = forked;
    if (activeSessionId) {
      engine.replaceHistory(activeSessionId, forked);
    }
    handleSend(newContent);
  }

  // ── Send message ──────────────────────────────────────────────────────────────
  async function handleSend(text: string) {
    if (isStreaming) return;
    chatError = eventProcessor.clearError({ messages, streamingMessageId, chatError }).chatError;

    let convId: string;
    try {
      convId = await ensureSession();
    } catch {
      chatError = eventProcessor.setError({ messages, streamingMessageId, chatError }, 'Could not start session').chatError;
      return;
    }

    const userMsg = createUserMessage(text, convId);
    messages = [...messages, userMsg];
    sessionMgr.saveMessage(convId, userMsg).catch((e) => console.warn('[MaiStack]', e));

    const sessionResult = await sessionOrchestrator.updateSessionTitleFromFirstMessage(
      { sessions, activeSessionId }, convId, text,
    );
    sessions = sessionResult.sessions;

    // Detect /compact before sending: capture token count for before/after comparison
    if (text.trim().toLowerCase() === '/compact') {
      compactPending = true;
      tokensBefore = contextTokens;
    }

    try {
      const sendOpts = { ...buildSendOptions(sessions, convId), permissionMode };
      await engine.sendMessage(text, convId, sendOpts);
    } catch {
      // ChatEngine emits message:error event; reset compact state on failure
      compactPending = false;
    }
  }

  // ── Provider settings ─────────────────────────────────────────────────────────
  async function handleSaveProviderConfig(newConfig: ProviderConfig): Promise<void> {
    if (activeSessionId) {
      engine.cancelMessage(activeSessionId);
      streamingMessageId = null;
    }
    await patchZaiCliSettings(providerConfig.activeProvider, newConfig.activeProvider, newConfig);
    providerConfig = newConfig;
    SettingsService.set('maistack.providerConfig', newConfig as unknown as string);
  }

  const activeProviderLabel = $derived(provider.name);

  // ── Context metrics ───────────────────────────────────────────────────────────
  let contextTokens = $derived(preferRealTokens(realTokenCount, estimateConversationTokens(messages)));
  let contextLimit = $derived(getContextLimit(providerConfig.activeProvider));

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
    compactPending = false;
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

  async function handleExportSession(sessionId: string, format: 'md' | 'json'): Promise<void> {
    try {
      const meta = sessions.find((s) => s.id === sessionId);
      if (!meta) return;

      // Load messages for session from disk
      let msgs: Message[] = [];
      if (sessionId === activeSessionId) {
        // Use in-memory messages if session is active
        msgs = [...messages];
      } else {
        // Load from disk
        const fullSession = await sessionMgr.loadSession(sessionId);
        if (fullSession) {
          msgs = fullSession.messages;
        }
      }

      const exportableSession = {
        title: meta.title,
        createdAt: meta.createdAt,
        updatedAt: meta.updatedAt,
        providerId: meta.providerId,
        messages: msgs,
      };

      // Sanitize filename: remove special chars
      const safeTitle = meta.title.replace(/[^a-zA-Z0-9\-_]/g, '_');
      const filename =
        format === 'md'
          ? `${safeTitle}_${Date.now()}.md`
          : `${safeTitle}_${Date.now()}.json`;

      if (format === 'md') {
        triggerDownload(toMarkdown(exportableSession), filename, 'text/markdown');
      } else {
        triggerDownload(toJSON(exportableSession), filename, 'application/json');
      }
    } catch {
      // Export failed: best-effort, no error UI required for this optional feature
      console.warn('[MaiStack] Export failed for session:', sessionId);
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
  bind:this={maistackEl}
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
      {syntaxTheme}
      {permissionMode}
      onOpenSessions={() => (sessionBrowserVisible = true)}
      onOpenGit={handleOpenGit}
      onOpenProviderSettings={() => (providerSettingsOpen = true)}
      onThemeToggle={handleThemeToggle}
      onToggleRunPanel={() => (runPanelVisible = !runPanelVisible)}
      onSyntaxThemeChange={handleSyntaxThemeChange}
      onPermissionModeChange={handlePermissionModeChange}
    />

    <div class="maistack-body">
      {#key activeSessionId ?? 'empty-session'}
        <ChatPanel
          {messages}
          {streamingMessageId}
          error={chatError}
          onEditMessage={handleEditMessage}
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
        {contextTokens}
        {contextLimit}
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
      onExportSession={handleExportSession}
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
