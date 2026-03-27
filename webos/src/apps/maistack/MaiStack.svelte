<script lang="ts">
  // MaiStack: AI-first IDE chat app - Hexagonal architecture refactoring
  // Layout: [Sidebar 250px] | [ChatPanel flex-1 + RunPanel collapsible] + [InputBar]
  // Domain: SessionOrchestrator, EngineEventProcessor | UI: MaiStackHeader

  import { onMount, onDestroy } from 'svelte';
  import type { EventBus } from '../../ipc/types';
  import { SettingsService } from '../../services/SettingsService';
  import { ChatEngine, type ChatEvent } from './domain/chat/ChatEngine';
  import { SessionManager } from './domain/sessions/SessionManager';
  import { forkConversation } from './domain/chat/MessageEditor';
  import { TabManager } from './domain/tabs/TabManager';
  import type { ConversationTab } from './domain/tabs/ConversationTab';
  import { isCliFork, buildForkSendOptions } from './domain/tabs/ForkStrategy';
  import TabBar from './components/TabBar.svelte';
  import type { SessionMeta } from './domain/sessions/SessionManager';
  import { SessionOrchestrator } from './domain/sessions/SessionOrchestrator';
  import { EngineEventProcessor } from './domain/chat/EngineEventProcessor';
  import type { Message } from './domain/chat/Message';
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
  import {
    getSyntaxThemeId,
    type SyntaxThemeId,
  } from './domain/themes/SyntaxThemes';
  import {
    subscribeThemeBus,
    applyContainerSyntaxTheme,
    exportSession,
    computeTokenSpeed,
    buildCompactNotice,
    fetchGitBranch,
    syncSessionOnMessageDone,
  } from './domain/useMaiStackEffects';
  import { getDefaultMode, type PermissionModeId } from './domain/permissions/PermissionMode';
  import { enqueue, dequeue, canEnqueue } from './domain/queue/MessageQueue';
  import { persistQueue, loadQueue, clearPersistedQueue } from './domain/queue/QueuePersistence';
  import { recoverSessionId } from './domain/sessions/SessionIdRecovery';
  import { collectGarbage, DEFAULT_GC_POLICY } from './domain/sessions/SessionGarbageCollector';

  interface Props {
    bus: EventBus;
    windowId?: string;
  }

  const { bus, windowId }: Props = $props();

  // ── Helper functions for $effect decomposition ──────────────────────────────
  // Pure functions (no Svelte runes, receive state as args, return new state)

  interface TokenSpeedState {
    streamStartTime: number;
    tokenSpeed: number | null;
    compactPending: boolean;
    realTokenCount: number | null;
  }

  interface TokenSpeedResult extends TokenSpeedState {
    extraMessages?: Message[];
    shouldProcessNextQueued: boolean;
  }

  function handleTokenSpeedSideEffects(
    event: ChatEvent,
    state: TokenSpeedState,
    messages: Message[],
    tokensBefore: number,
    activeSessionId: string | null,
    tab: ConversationTab | undefined,
  ): TokenSpeedResult {
    const result: TokenSpeedResult = { ...state, shouldProcessNextQueued: false };

    if (event.type === 'message:error') {
      result.compactPending = false;
    } else if (event.type === 'message:start') {
      result.streamStartTime = Date.now();
      result.tokenSpeed = null;
    } else if (event.type === 'message:chunk' && event.chunk?.type === 'text' && state.streamStartTime > 0) {
      const speed = computeTokenSpeed(messages, event.chunk.text?.length ?? 0, state.streamStartTime);
      if (speed !== null) result.tokenSpeed = speed;
    } else if (event.type === 'message:done') {
      result.tokenSpeed = null;
      if (state.compactPending) {
        result.compactPending = false;
        result.extraMessages = [buildCompactNotice(tokensBefore, messages, state.realTokenCount ?? 0, activeSessionId ?? null)];
      }
      result.shouldProcessNextQueued = true;
    } else if (event.type === 'message:usage' && event.usage) {
      result.realTokenCount = event.usage.inputTokens + event.usage.outputTokens;
      if (tab) {
        tab.state.realTokenCount = result.realTokenCount;
      }
    }

    return result;
  }

  interface SessionSyncResult {
    sessions: SessionMeta[];
    tabs: ConversationTab[];
    chatError: string | null;
  }

  function handleSessionSync(
    event: ChatEvent,
    tab: ConversationTab | undefined,
    tabs: ConversationTab[],
    sessions: SessionMeta[],
    activeSessionId: string | null,
    permissionMode: PermissionModeId,
  ): SessionSyncResult | null {
    if (event.type !== 'message:done') return null;

    if (event.sessionId && activeSessionId) {
      const synced = syncSessionOnMessageDone(event, tab, tabs, sessions, activeSessionId, permissionMode);
      return { sessions: synced.sessions, tabs: synced.tabs, chatError: null };
    }

    if (!event.sessionId && activeSessionId) {
      const recoveredId = recoverSessionId({
        tabClaudeSessionId: tab?.claudeSessionId ?? undefined,
        sessionMeta: sessions.find((s) => s.id === activeSessionId),
      });
      if (recoveredId) {
        const recoveredEvent = { ...event, sessionId: recoveredId };
        const synced = syncSessionOnMessageDone(recoveredEvent, tab, tabs, sessions, activeSessionId, permissionMode);
        console.debug('[MaiStack] P0-2: recovered claudeSessionId from fallback:', recoveredId, 'convId:', event.conversationId);
        return { sessions: synced.sessions, tabs: synced.tabs, chatError: null };
      }
      console.warn('[MaiStack] P0-2: could not recover claudeSessionId — next send will start fresh. convId:', event.conversationId);
      return {
        sessions,
        tabs,
        chatError: 'Session context lost — the next message may start a fresh conversation. Please check server status.',
      };
    }

    return null;
  }

  // ── Theme sync ──────────────────────────────────────────────────────────────
  let theme = $state<ThemeMode>((SettingsService.getSync('theme') as ThemeMode | null) ?? 'light');

  $effect(() => {
    return subscribeThemeBus(bus, (mode) => { theme = mode; });
  });

  // ── Syntax theme ────────────────────────────────────────────────────────────
  let syntaxTheme = $state<SyntaxThemeId>(getSyntaxThemeId());

  // Ref to the maistack container element for scoped CSS var injection
  let maistackEl = $state<HTMLElement | null>(null);

  $effect(() => {
    applyContainerSyntaxTheme(maistackEl, syntaxTheme);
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

  // ── Tab management ───────────────────────────────────────────────────────────
  // One ChatEngine + EngineEventProcessor per tab; provider is shared + swappable.
  const tabManager = new TabManager({
    createEngine: () => new ChatEngine(provider),
    createEventProcessor: () => new EngineEventProcessor({
      sessionManager: sessionMgr,
      onPersistenceError: (op, _err) => {
        persistenceWarning = `Could not save ${op === 'save' ? 'message' : 'session data'} — retries exhausted. Check server status.`;
      },
    }),
  });
  const _rootTab = tabManager.createRootTab();
  let tabs = $state<ConversationTab[]>([_rootTab]);
  let activeTabId = $state<string>(_rootTab.id);
  let activeTab = $derived(tabs.find((t) => t.id === activeTabId) ?? tabs[0]);

  // ── State ────────────────────────────────────────────────────────────────────
  let messages = $state<Message[]>([]);
  let sessions = $state<SessionMeta[]>([]);
  let activeSessionId = $state<string | null>(null);
  let streamingMessageId = $state<string | null>(null);
  let chatError = $state<string | null>(null);
  let persistenceWarning = $state<string | null>(null);
  let loadingSession = $state(false);
  // P1-1: last successfully-staged message text, used by retryLastMessage() after connection loss.
  let lastSentText = $state<string | null>(null);
  const isConnectionLostError = $derived(chatError?.startsWith('CONNECTION_LOST:') ?? false);

  // P2-4: lazy tail-load truncation flag
  let sessionTruncated = $state(false);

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

  // Footer metrics + compact detection
  let gitBranch = $state<string>('');
  let tokenSpeed = $state<number | null>(null);
  let streamStartTime = $state<number>(0);
  let realTokenCount = $state<number | null>(null); // null = no real data, use estimate
  let compactPending = $state(false);
  let tokensBefore = $state(0);
  let messageQueue = $state<string[]>([]);

  // Derive engine/processor from the active tab; sessionOrchestrator follows engine.
  let engine = $derived(activeTab.engine);
  let sessionOrchestrator = $derived(new SessionOrchestrator({ sessionManager: sessionMgr, engine }));
  let eventProcessor = $derived(activeTab.eventProcessor);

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
    const tabId = activeTabId;
    const currentEngine = engine;
    const currentEventProcessor = eventProcessor;

    const unsubEngine = currentEngine.onEvent((event) => {
      const newState = currentEventProcessor.processEvent(
        event,
        { messages, streamingMessageId, chatError },
        activeSessionId,
        sessions,
        permissionMode
      );

      messages = newState.messages;
      streamingMessageId = newState.streamingMessageId;
      chatError = newState.chatError;

      const tab = tabs.find((t) => t.id === tabId);
      if (tab) {
        tab.state.messages = newState.messages;
        tab.state.streamingMessageId = newState.streamingMessageId;
        tab.state.chatError = newState.chatError;
      }

      // Handle token speed tracking and compact message generation
      const speedResult = handleTokenSpeedSideEffects(
        event,
        { streamStartTime, tokenSpeed, compactPending, realTokenCount },
        messages,
        tokensBefore,
        activeSessionId,
        tab,
      );
      streamStartTime = speedResult.streamStartTime;
      tokenSpeed = speedResult.tokenSpeed;
      compactPending = speedResult.compactPending;
      realTokenCount = speedResult.realTokenCount;
      if (speedResult.extraMessages) {
        messages = [...messages, ...speedResult.extraMessages];
      }
      if (speedResult.shouldProcessNextQueued) {
        processNextQueued();
      }

      // Handle session sync and recovery
      const syncResult = handleSessionSync(event, tab, tabs, sessions, activeSessionId, permissionMode);
      if (syncResult) {
        sessions = syncResult.sessions;
        tabs = syncResult.tabs;
        if (syncResult.chatError) {
          chatError = syncResult.chatError;
        }
      }
    });
    return () => {
      unsubEngine();
    };
  });

  // ── Sync provider to all tab engines when provider changes ─────────────────
  $effect(() => {
    const currentProvider = provider;
    for (const tab of tabs) {
      tab.engine.setProvider(currentProvider);
    }
  });

  // ── Session management (via SessionOrchestrator) ───────────────────────────
  async function ensureSession(): Promise<string> {
    if (activeSessionId) {
      // Ensure active tab always has sessionId in sync (guard for new chat / load session paths)
      const tab = tabs.find((t) => t.id === activeTabId);
      if (tab && !tab.sessionId) tab.sessionId = activeSessionId;
      return activeSessionId;
    }
    const orchestrator = sessionOrchestrator;
    const result = await orchestrator.handleNewChat(
      { sessions, activeSessionId },
      provider.id,
      streamingMessageId,
      permissionMode
    );
    sessions = result.sessions;
    activeSessionId = result.activeSessionId;
    // P0-1: Persist last active session for auto-restore on page reload.
    if (result.activeSessionId) {
      SettingsService.set('maistack.lastActiveSessionId', result.activeSessionId);
    }
    // Keep the active tab's sessionId in sync with the MaiStack session.
    const tab = tabs.find((t) => t.id === activeTabId);
    if (tab && result.activeSessionId) {
      tab.sessionId = result.activeSessionId;
    }
    if (!result.activeSessionId) {
      throw new Error('Session orchestrator did not return an active session id');
    }
    return result.activeSessionId;
  }

  async function handleNewChat() {
    if (loadingSession) return;
    loadingSession = true;
    try {
      const orchestrator = sessionOrchestrator;
      const result = await orchestrator.handleNewChat(
        { sessions, activeSessionId },
        provider.id,
        activeSessionId,
        permissionMode
      );
      sessions = result.sessions;
      activeSessionId = result.activeSessionId;
      // P0-1: Persist last active session for auto-restore on page reload.
      if (result.activeSessionId) {
        SettingsService.set('maistack.lastActiveSessionId', result.activeSessionId);
      }
      // Sync root tab sessionId + reset claudeSessionId for fork correctness (BUG-001/BUG-002)
      const rootTab = tabs[0];
      if (rootTab && result.activeSessionId) {
        rootTab.sessionId = result.activeSessionId;
        rootTab.claudeSessionId = null;
      }
      messages = [];
      messageQueue = [];
      syncQueueToTab();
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
        // P0-1: Persist last active session for auto-restore on page reload.
        if (result.activeSessionId) {
          SettingsService.set('maistack.lastActiveSessionId', result.activeSessionId);
        }
        // Sync root tab sessionId so fork button works after session load (BUG-001)
        const rootTab = tabs[0];
        if (rootTab && result.activeSessionId) {
          rootTab.sessionId = result.activeSessionId;
          // Restore claudeSessionId so --resume works correctly after page reload.
          const loadedMeta = result.sessions.find((s) => s.id === result.activeSessionId);
          rootTab.claudeSessionId = loadedMeta?.claudeSessionId ?? null;
        }
        realTokenCount = null;
        const session = await sessionMgr.loadSessionTail(sessionId, 100);
        if (session) {
          messages = [...session.messages];
          sessionTruncated = session.isTruncated;
        } else {
          sessionTruncated = false;
        }
        // P2-3: restore persisted queue for this session
        messageQueue = loadQueue(sessionId);
        syncQueueToTab();
      }
    } catch {
      // Session load failed: surface error to user (fallback to error state)
      chatError = 'Failed to load session';
    } finally {
      loadingSession = false;
    }
  }

  async function loadFullSession(): Promise<void> {
    if (!activeSessionId) return;
    const session = await sessionMgr.loadSession(activeSessionId);
    if (!session) return;
    messages = session.messages;
    sessionTruncated = false;
  }

  // ── Session rename + favorite ─────────────────────────────────────────────────
  async function handleRenameSession(sessionId: string, newTitle: string): Promise<void> {
    const result = await sessionOrchestrator.handleRenameSession(
      { sessions, activeSessionId }, sessionId, newTitle,
    );
    sessions = result.sessions;
  }

  async function handleToggleFavorite(sessionId: string): Promise<void> {
    const result = await sessionOrchestrator.handleToggleFavorite(
      { sessions, activeSessionId }, sessionId,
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

  // ── Tab handlers ──────────────────────────────────────────────────────────────
  function handleCreateFork(): void {
    try {
      const { tab, warning } = tabManager.createForkTab();
      // Snapshot current $state into root tab before switching
      const prevTab = tabs.find((t) => t.id === activeTabId);
      if (prevTab) {
        prevTab.state.messages = messages;
        prevTab.state.streamingMessageId = streamingMessageId;
        prevTab.state.chatError = chatError;
        prevTab.state.realTokenCount = realTokenCount;
        prevTab.state.queuedMessages = [...messageQueue];
      }
      tabs = [...tabManager.tabs];
      activeTabId = tab.id;
      messages = [...tab.state.messages];
      streamingMessageId = null;
      chatError = null;
      realTokenCount = null;
      messageQueue = [];
      activeSessionId = null; // Fork tab has no session until first message
      if (warning) console.info('[MaiStack fork]', warning);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      chatError =
        msg === 'MAX_TABS_REACHED' ? 'Maximum tabs reached (3)' :
        msg === 'NO_SESSION_TO_FORK' ? 'Send a message first to start a conversation before forking.' :
        msg;
    }
  }

  function handleCloseTab(tabId: string): void {
    tabManager.closeTab(tabId);
    tabs = [...tabManager.tabs];
    const newActive = tabManager.getActiveTab();
    if (!newActive) return;
    activeTabId = newActive.id;
    messages = [...newActive.state.messages];
    streamingMessageId = newActive.state.streamingMessageId;
    chatError = newActive.state.chatError;
    realTokenCount = newActive.state.realTokenCount;
    messageQueue = [...newActive.state.queuedMessages];
    activeSessionId = newActive.sessionId;
  }

  function handleActivateTab(tabId: string): void {
    // Save current $state to the departing tab
    const prev = tabs.find((t) => t.id === activeTabId);
    if (prev) {
      prev.state.messages = messages;
      prev.state.streamingMessageId = streamingMessageId;
      prev.state.chatError = chatError;
      prev.state.realTokenCount = realTokenCount;
      prev.state.queuedMessages = [...messageQueue];
    }
    tabManager.setActiveTab(tabId);
    activeTabId = tabId;
    const newTab = tabs.find((t) => t.id === tabId);
    if (!newTab) return;
    messages = [...newTab.state.messages];
    streamingMessageId = newTab.state.streamingMessageId;
    chatError = newTab.state.chatError;
    realTokenCount = newTab.state.realTokenCount;
    messageQueue = [...newTab.state.queuedMessages];
    activeSessionId = newTab.sessionId;
  }

  // ── Send message ──────────────────────────────────────────────────────────────
  async function handleSend(text: string) {
    if (isStreaming) return;
    lastSentText = text; // P1-1: capture for connection-lost retry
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
      const currentTab = tabs.find((t) => t.id === activeTabId);
      let sendOpts = buildSendOptions(sessions, convId, permissionMode) ?? { permissionMode };

      // Fork first-message: attach --fork-session for CLI providers.
      if (currentTab?.type === 'fork' && currentTab.forkPending) {
        if (isCliFork(providerConfig.activeProvider)) {
          sendOpts = buildForkSendOptions(currentTab.parentClaudeSessionId, permissionMode);
        }
        // API providers: messages already snapshotted in-memory — no special opts needed.
      }

      await engine.sendMessage(text, convId, sendOpts);
    } catch (e) {
      // ChatEngine emits message:error event; reset compact state on failure
      console.debug('[MaiStack] sendMessage threw unexpectedly:', e);
      compactPending = false;
    }
  }

  // P1-1: Retry last message after connection-lost error (clears error then re-sends).
  function retryLastMessage(): void {
    if (!lastSentText || isStreaming) return;
    chatError = null;
    void handleSend(lastSentText);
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
    processNextQueued();
  }

  // ── Message queue ──────────────────────────────────────────────────────────────
  function syncQueueToTab(): void {
    const tab = tabs.find((t) => t.id === activeTabId);
    if (tab) tab.state.queuedMessages = [...messageQueue];
  }

  function handleQueue(text: string): boolean {
    if (!canEnqueue(messageQueue, text)) return false;
    messageQueue = enqueue(messageQueue, text);
    syncQueueToTab();
    persistQueue(activeSessionId, messageQueue);  // P2-3: survive reload
    return true;
  }

  function processNextQueued(): void {
    if (messageQueue.length === 0) return;
    const result = dequeue(messageQueue);
    messageQueue = result.rest;
    syncQueueToTab();
    persistQueue(activeSessionId, messageQueue);  // P2-3: keep persisted queue in sync
    const nextMessage = result.next;
    if (nextMessage) {
      queueMicrotask(() => handleSend(nextMessage));
    }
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
      const result = await sessionOrchestrator.handleDeleteSession(
        { sessions, activeSessionId }, sessionId,
      );
      sessions = result.sessions;
      activeSessionId = result.activeSessionId;
      clearPersistedQueue(sessionId);  // P2-3: remove stale queue for deleted session
      if (activeSessionId === null) {
        messages = [];
        messageQueue = [];
        syncQueueToTab();
        // P0-1: Clear persisted last active session so reload does not attempt to restore deleted session.
        SettingsService.set('maistack.lastActiveSessionId', '');
      }
    } catch (e) {
      // Delete failed: non-blocking, user can retry (best-effort cleanup)
      console.debug('[MaiStack] deleteSession failed for session:', sessionId, e);
    }
  }

  async function handleExportSession(sessionId: string, format: 'md' | 'json'): Promise<void> {
    try {
      await exportSession(sessionId, format, sessions, activeSessionId, messages, sessionMgr);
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
    // P0-1: Auto-restore last active session after page reload.
    const lastActiveId = SettingsService.getSync('maistack.lastActiveSessionId') as string | null;
    if (lastActiveId && sessions.some((s) => s.id === lastActiveId)) {
      await handleLoadSession(lastActiveId);
    }
    // P2-1: Session GC — prune old/excess sessions via idle callback (non-blocking)
    const runGc = async () => {
      const { toDelete } = collectGarbage(sessions, DEFAULT_GC_POLICY);
      for (const id of toDelete) {
        try {
          await sessionMgr.deleteSession(id);
          clearPersistedQueue(id);
        } catch {
          // GC deletion is best-effort; ignore individual failures
        }
      }
      if (toDelete.length > 0) {
        sessions = sessions.filter((s) => !toDelete.includes(s.id));
      }
    };
    if (typeof requestIdleCallback !== 'undefined') {
      requestIdleCallback(() => { void runGc(); });
    } else {
      setTimeout(() => { void runGc(); }, 5000);
    }

    // Fetch git branch for footer metrics (non-blocking, best-effort)
    gitBranch = await fetchGitBranch(MAIS_ROOT);
  });

  onDestroy(() => {
    // $effect auto-cleans unsubEngine. Destroy all tab engines.
    tabManager.destroyAll();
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

    <div class="maistack-tabbar">
      <TabBar
        {tabs}
        {activeTabId}
        canCreateFork={tabs.length < 3}
        onCreateFork={handleCreateFork}
        onCloseTab={handleCloseTab}
        onActivateTab={handleActivateTab}
      />
    </div>

    <div class="maistack-body">
      {#if persistenceWarning}
        <div class="persistence-warning" role="alert">
          <span>{persistenceWarning}</span>
          <button onclick={() => (persistenceWarning = null)} aria-label="Dismiss warning">✕</button>
        </div>
      {/if}
      {#if isConnectionLostError && lastSentText && !isStreaming}
        <div class="persistence-warning" role="alert">
          <span>Connection lost — last message may not have been received by the server.</span>
          <button onclick={retryLastMessage}>Retry</button>
          <button onclick={() => (chatError = null)} aria-label="Dismiss">✕</button>
        </div>
      {/if}
      {#if sessionTruncated}
        <div class="truncation-banner">
          Mostrando los ultimos 100 mensajes.
          <button onclick={loadFullSession}>Cargar todo</button>
        </div>
      {/if}
      {#key activeTabId}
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
        onQueue={handleQueue}
        queueSize={messageQueue.length}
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
  @import './maistack-layout.css';

  .truncation-banner {
    padding: 6px 12px;
    background: var(--os-surface-alt, #f5f5f5);
    border-bottom: 1px solid var(--os-border, #e0e0e0);
    font-size: 0.8rem;
    color: var(--os-text-secondary, #666);
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .truncation-banner button {
    font-size: 0.8rem;
    color: var(--os-accent, #2563eb);
    background: none;
    border: none;
    cursor: pointer;
    text-decoration: underline;
  }
</style>
