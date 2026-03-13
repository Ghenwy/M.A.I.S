<script lang="ts">
  // ChatPanel: scrollable message list with auto-scroll and streaming support.
  // Handles: message list, streaming state, empty state, error state.

  import { onMount, tick } from 'svelte';
  import type { Message } from '../domain/chat/Message';
  import MessageBubble from './MessageBubble.svelte';

  interface Props {
    messages: Message[];
    // ID of the message currently streaming (assistant typing). null = not streaming.
    streamingMessageId: string | null;
    error: string | null;
  }

  const { messages, streamingMessageId, error }: Props = $props();

  let scrollEl: HTMLDivElement;
  let userScrolledUp = $state(false);

  // Determine the streaming message (last message if it matches streamingMessageId)
  const streamingMsg = $derived(
    streamingMessageId !== null
      ? messages.find((m) => m.id === streamingMessageId) ?? null
      : null,
  );

  // Auto-scroll: scroll to bottom when messages update, unless user scrolled up.
  $effect(() => {
    // Depend on messages length and streaming message content to re-trigger.
    void messages.length;
    void streamingMsg?.content;

    if (!userScrolledUp) {
      scrollToBottom();
    }
  });

  async function scrollToBottom() {
    await tick();
    if (scrollEl) {
      scrollEl.scrollTop = scrollEl.scrollHeight;
    }
  }

  function handleScroll() {
    if (!scrollEl) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollEl;
    const isAtBottom = scrollHeight - scrollTop - clientHeight < 40;
    // User scrolled up: stop auto-scroll. Scrolled back down: resume.
    userScrolledUp = !isAtBottom;
    void scrollTop; // reference to avoid lint warning; value captured via closure
  }

  onMount(() => {
    scrollToBottom();
  });
</script>

<div
  class="chat-panel"
  bind:this={scrollEl}
  onscroll={handleScroll}
  role="log"
  aria-live="polite"
  aria-label="Chat messages"
>
  {#if messages.length === 0 && !error}
    <div class="chat-panel-empty">
      <div class="chat-panel-empty-icon" aria-hidden="true">&#128172;</div>
      <p class="chat-panel-empty-text">Start a conversation...</p>
      <p class="chat-panel-empty-hint">
        Type a message below and press Enter or Ctrl+Enter to send.
      </p>
    </div>
  {:else}
    <div class="chat-panel-messages">
      {#each messages as msg (msg.id)}
        <MessageBubble
          message={msg}
          streaming={streamingMessageId === msg.id}
        />
      {/each}
    </div>
  {/if}

  {#if error}
    <div class="chat-panel-error" role="alert">
      <span class="chat-panel-error-icon" aria-hidden="true">&#9888;</span>
      <span>{error}</span>
    </div>
  {/if}

  {#if !userScrolledUp && messages.length > 0}
    <!-- Spacer so last bubble is never flush against InputBar -->
    <div class="chat-panel-bottom-spacer" aria-hidden="true"></div>
  {/if}

  {#if userScrolledUp}
    <button
      class="chat-panel-scroll-btn"
      onclick={scrollToBottom}
      aria-label="Scroll to latest message"
    >
      Latest &#8595;
    </button>
  {/if}
</div>

<style>
  .chat-panel {
    flex: 1;
    overflow-y: auto;
    overflow-x: hidden;
    padding: 12px 16px;
    display: flex;
    flex-direction: column;
    gap: 0;
    position: relative;
    scroll-behavior: smooth;
  }

  .chat-panel-empty {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    color: var(--os-text-secondary, #888);
    padding: 40px 24px;
    text-align: center;
  }

  .chat-panel-empty-icon {
    font-size: 36px;
    margin-bottom: 8px;
  }

  .chat-panel-empty-text {
    margin: 0;
    font-size: 15px;
    font-weight: 600;
    color: var(--os-text);
  }

  .chat-panel-empty-hint {
    margin: 0;
    font-size: 12px;
    color: var(--os-text-secondary, #888);
    max-width: 280px;
  }

  .chat-panel-messages {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding-bottom: 8px;
  }

  .chat-panel-error {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
    margin: 8px 0;
    background: color-mix(in srgb, var(--os-error) 12%, transparent);
    border: 1px solid var(--os-error);
    border-radius: 8px;
    color: var(--os-error);
    font-size: 13px;
  }

  .chat-panel-error-icon {
    font-size: 14px;
    flex-shrink: 0;
  }

  .chat-panel-bottom-spacer {
    height: 8px;
    flex-shrink: 0;
  }

  .chat-panel-scroll-btn {
    position: sticky;
    bottom: 8px;
    align-self: center;
    padding: 6px 16px;
    background: var(--os-accent);
    color: var(--os-text-inverse);
    border: none;
    border-radius: 16px;
    font-size: 12px;
    cursor: pointer;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15); /* drop shadow — not a brand color token */
    transition: opacity 0.15s;
  }

  .chat-panel-scroll-btn:hover {
    opacity: 0.9;
  }

  .chat-panel-scroll-btn:focus-visible {
    outline: 2px solid var(--os-accent);
    outline-offset: 2px;
  }
</style>
