<script lang="ts">
  // ChatPanel: scrollable message list with auto-scroll and streaming support.
  // Handles: message list, streaming state, empty state, error state.

  import { onDestroy, onMount, tick } from 'svelte';
  import { fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import type { Message } from '../domain/chat/Message';
  import MessageBubble from './MessageBubble.svelte';

  interface Props {
    messages: Message[];
    // ID of the message currently streaming (assistant typing). null = not streaming.
    streamingMessageId: string | null;
    error: string | null;
    onEditMessage?: (messageIndex: number, newContent: string) => void;
  }

  const { messages, streamingMessageId, error, onEditMessage }: Props = $props();

  let scrollEl = $state<HTMLDivElement | undefined>(undefined);
  let messagesEl = $state<HTMLDivElement | undefined>(undefined);
  let bottomSentinelEl = $state<HTMLDivElement | undefined>(undefined);
  let programmaticScroll = false;
  let isAtBottom = $state(true);
  let hasUserManuallyScrolledUp = $state(false);
  let previousMessageCount = 0;
  let observer: IntersectionObserver | undefined;
  let resizeObserver: ResizeObserver | undefined;
  let observedMessagesEl: HTMLDivElement | undefined;
  let scrollReleaseTimer: ReturnType<typeof setTimeout> | undefined;

  // Determine the streaming message (last message if it matches streamingMessageId)
  const streamingMsg = $derived(
    streamingMessageId !== null
      ? messages.find((m) => m.id === streamingMessageId) ?? null
      : null,
  );
  const messageLayoutSignature = $derived.by(() =>
    messages
      .map((message) => {
        const renderSignature =
          message.renderBlocks
            ?.map((block) =>
              block.type === 'text'
                ? `${block.id}:${block.content.length}`
                : `${block.dispatchId}:${block.status}:${block.collapsed ? 1 : 0}:${block.agents.length}:${block.toolGroups.length}`,
            )
            .join('|') ?? '';

        return `${message.id}:${message.content.length}:${renderSignature}`;
      })
      .join('||'),
  );

  // Auto-scroll: scroll to bottom when messages update, unless user scrolled up.
  $effect(() => {
    void messageLayoutSignature;
    void streamingMsg?.content;

    if (previousMessageCount === 0 && messages.length > 0) {
      hasUserManuallyScrolledUp = false;
      isAtBottom = true;
    }
    if (messages.length === 0) {
      hasUserManuallyScrolledUp = false;
      isAtBottom = true;
    }
    previousMessageCount = messages.length;

    if (!hasUserManuallyScrolledUp) {
      void scrollToBottom();
    }
  });

  async function scrollToBottom(resetManualState = false, behavior: ScrollBehavior = 'auto') {
    if (!scrollEl) return;
    programmaticScroll = true;
    if (scrollReleaseTimer) {
      clearTimeout(scrollReleaseTimer);
      scrollReleaseTimer = undefined;
    }
    if (resetManualState) {
      hasUserManuallyScrolledUp = false;
    }
    await tick();
    if (!scrollEl) {
      programmaticScroll = false;
      return;
    }
    scrollEl.scrollTo({ top: scrollEl.scrollHeight, behavior });
    scrollReleaseTimer = setTimeout(() => {
      programmaticScroll = false;
      scrollReleaseTimer = undefined;
    }, behavior === 'smooth' ? 360 : 32);
  }

  function handleScroll() {
    if (!scrollEl || programmaticScroll) return;
    const gap = scrollEl.scrollHeight - scrollEl.scrollTop - scrollEl.clientHeight;
    const nearBottom = gap <= 24;
    isAtBottom = nearBottom;
    hasUserManuallyScrolledUp = !nearBottom;
  }

  onMount(async () => {
    await tick();
    observer = new IntersectionObserver(
      ([entry]) => {
        isAtBottom = entry?.isIntersecting ?? false;
      },
      {
        root: scrollEl,
        threshold: 0.99,
      },
    );
    resizeObserver = new ResizeObserver(() => {
      if (!hasUserManuallyScrolledUp) {
        void scrollToBottom();
      }
    });
    if (messagesEl) {
      observedMessagesEl = messagesEl;
      resizeObserver.observe(messagesEl);
    }
    if (bottomSentinelEl) {
      observer.observe(bottomSentinelEl);
    }
    void scrollToBottom(true);
  });

  $effect(() => {
    if (!resizeObserver) return;
    if (observedMessagesEl === messagesEl) return;

    if (observedMessagesEl) {
      resizeObserver.unobserve(observedMessagesEl);
    }

    observedMessagesEl = messagesEl;

    if (messagesEl) {
      resizeObserver.observe(messagesEl);
    }
  });

  onDestroy(() => {
    observer?.disconnect();
    resizeObserver?.disconnect();
    if (scrollReleaseTimer) {
      clearTimeout(scrollReleaseTimer);
    }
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
      <div class="chat-panel-empty-logo" aria-hidden="true">
        <svg viewBox="0 0 48 48" fill="none" width="44" height="44">
          <rect width="48" height="48" rx="14" fill="url(#empty-grad)" opacity="0.12"/>
          <rect width="48" height="48" rx="14" stroke="url(#empty-grad)" stroke-width="1.5" fill="none" opacity="0.3"/>
          <path d="M14 30a10 10 0 0 1 10-10h10" stroke="url(#empty-grad)" stroke-width="2" stroke-linecap="round" opacity="0.7"/>
          <circle cx="34" cy="20" r="2.5" fill="url(#empty-grad)" opacity="0.8"/>
          <path d="M24 20v8" stroke="url(#empty-grad)" stroke-width="2" stroke-linecap="round" opacity="0.5"/>
          <defs>
            <linearGradient id="empty-grad" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop style="stop-color: var(--ms-empty-grad-start, #F26522)"/>
              <stop offset="1" style="stop-color: var(--ms-empty-grad-end, #C2410C)"/>
            </linearGradient>
          </defs>
        </svg>
      </div>
      <p class="chat-panel-empty-title">Start a conversation</p>
      <p class="chat-panel-empty-hint">Ask Claude to build, debug, explain, or refactor code.</p>
      <div class="chat-panel-empty-chips" aria-hidden="true">
        <span class="chat-panel-empty-chip">Build a React component</span>
        <span class="chat-panel-empty-chip">Debug an error</span>
        <span class="chat-panel-empty-chip">Explain this code</span>
      </div>
    </div>
  {:else}
    <div class="chat-panel-messages" bind:this={messagesEl}>
      {#each messages as msg, i (msg.id)}
        {#if msg.isCompactNotice}
          <div class="compact-notice" role="status" aria-label="Context compacted">
            <span class="compact-notice-icon" aria-hidden="true">&#10227;</span>
            <span class="compact-notice-text">{msg.content}</span>
          </div>
        {:else}
          <MessageBubble
            message={msg}
            streaming={streamingMessageId === msg.id}
            messageIndex={i}
            onEditMessage={onEditMessage}
          />
        {/if}
      {/each}
    </div>
  {/if}

  {#if error}
    <div class="chat-panel-error" role="alert">
      <span class="chat-panel-error-icon" aria-hidden="true">&#9888;</span>
      <span>{error}</span>
    </div>
  {/if}

  <!-- Spacer so last bubble is never flush against InputBar -->
  <div class="chat-panel-bottom-spacer" aria-hidden="true"></div>
  <div class="chat-panel-bottom-sentinel" bind:this={bottomSentinelEl} aria-hidden="true"></div>

  {#if hasUserManuallyScrolledUp && !isAtBottom}
    <button
      class="chat-panel-scroll-btn"
      transition:fly={{ y: 16, duration: 240, easing: cubicOut }}
      onclick={() => scrollToBottom(true, 'smooth')}
      aria-label="Scroll to latest message"
    >
      Latest &#8595;
    </button>
  {/if}
</div>

<style>
  @import './chat-panel.css';
</style>
