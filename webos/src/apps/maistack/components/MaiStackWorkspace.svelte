<script lang="ts">
  import type { Message } from '../domain/chat/Message';
  import type { RunProcess } from '../domain/run/RunLauncher';
  import ChatPanel from './ChatPanel.svelte';
  import InputBar from './InputBar.svelte';
  import RunPanel from './RunPanel.svelte';

  interface Props {
    persistenceWarning: string | null;
    onDismissPersistenceWarning: () => void;
    isConnectionLostError: boolean;
    lastSentText: string | null;
    isStreaming: boolean;
    onRetryLastMessage: () => void;
    onDismissChatError: () => void;
    sessionTruncated: boolean;
    onLoadFullSession: () => void | Promise<void>;
    activeTabId: string;
    messages: Message[];
    streamingMessageId: string | null;
    chatError: string | null;
    onEditMessage: (messageIndex: number, newContent: string) => void;
    onSend: (text: string) => void | Promise<void>;
    onStop: () => void;
    onQueue: (text: string) => boolean;
    queueSize: number;
    loadingSession: boolean;
    gitBranch: string;
    tokenSpeed: number | null;
    contextTokens: number;
    contextLimit: number;
    runPanelVisible: boolean;
    runProcesses: RunProcess[];
    onKillProcess: (processId: string) => void;
    onClearCompleted: () => void;
  }

  const {
    persistenceWarning,
    onDismissPersistenceWarning,
    isConnectionLostError,
    lastSentText,
    isStreaming,
    onRetryLastMessage,
    onDismissChatError,
    sessionTruncated,
    onLoadFullSession,
    activeTabId,
    messages,
    streamingMessageId,
    chatError,
    onEditMessage,
    onSend,
    onStop,
    onQueue,
    queueSize,
    loadingSession,
    gitBranch,
    tokenSpeed,
    contextTokens,
    contextLimit,
    runPanelVisible,
    runProcesses,
    onKillProcess,
    onClearCompleted,
  }: Props = $props();
</script>

<div class="maistack-body">
  {#if persistenceWarning}
    <div class="persistence-warning" role="alert">
      <span>{persistenceWarning}</span>
      <button onclick={onDismissPersistenceWarning} aria-label="Dismiss warning">✕</button>
    </div>
  {/if}

  {#if isConnectionLostError && lastSentText && !isStreaming}
    <div class="persistence-warning" role="alert">
      <span>Connection lost — last message may not have been received by the server.</span>
      <button onclick={onRetryLastMessage}>Retry</button>
      <button onclick={onDismissChatError} aria-label="Dismiss">✕</button>
    </div>
  {/if}

  {#if sessionTruncated}
    <div class="truncation-banner">
      Mostrando los ultimos 100 mensajes.
      <button onclick={onLoadFullSession}>Cargar todo</button>
    </div>
  {/if}

  {#key activeTabId}
    <ChatPanel
      {messages}
      {streamingMessageId}
      error={chatError}
      {onEditMessage}
    />
  {/key}

  <InputBar
    onSend={onSend}
    onStop={onStop}
    onQueue={onQueue}
    queueSize={queueSize}
    disabled={loadingSession}
    streaming={isStreaming}
    {gitBranch}
    {tokenSpeed}
    messageCount={messages.length}
    {contextTokens}
    {contextLimit}
  />
</div>

{#if runPanelVisible}
  <div class="maistack-run-panel">
    <RunPanel
      processes={runProcesses}
      onKill={onKillProcess}
      onClearCompleted={onClearCompleted}
    />
  </div>
{/if}

<style>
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
