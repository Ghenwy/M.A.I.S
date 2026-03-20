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
  .chat-panel {
    flex: 1;
    overflow-y: auto;
    overflow-x: hidden;
    padding: 22px 24px;
    display: flex;
    flex-direction: column;
    gap: 18px;
    position: relative;
    background:
      radial-gradient(ellipse 80% 60% at 20% 10%, var(--ms-atmo-chat-warm, rgba(242, 101, 34, 0.012)) 0%, transparent 58%),
      radial-gradient(ellipse 60% 80% at 82% 92%, var(--ms-atmo-chat-cool, rgba(101, 116, 138, 0.04)) 0%, transparent 60%),
      linear-gradient(180deg, rgba(255, 255, 255, 0.14), transparent 26%),
      var(--ms-surface-0, #f6f2eb);
  }

  .chat-panel-empty {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 12px;
    padding: 56px 32px;
    text-align: center;
    max-width: 560px;
    align-self: center;
  }

  .chat-panel-empty-logo {
    margin-bottom: 4px;
    animation: ms-enter-soft var(--ms-dur-base) var(--ms-ease-emphasized) both;
  }

  .chat-panel-empty-title {
    margin: 0;
    font-size: 18px;
    font-weight: 700;
    color: var(--ms-text-title, #16151b);
    letter-spacing: var(--ms-tracking-tight, -0.02em);
    animation: ms-enter-soft var(--ms-dur-base) var(--ms-ease-emphasized) 80ms both;
  }

  .chat-panel-empty-hint {
    margin: 0;
    font-size: 13px;
    color: var(--ms-text-label, #5c5966);
    max-width: 300px;
    line-height: 1.6;
    animation: ms-enter-soft var(--ms-dur-base) var(--ms-ease-emphasized) 160ms both;
  }

  .chat-panel-empty-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    justify-content: center;
    margin-top: 12px;
    animation: ms-enter-soft var(--ms-dur-base) var(--ms-ease-emphasized) 240ms both;
  }

  .chat-panel-empty-chip {
    display: inline-block;
    padding: 7px 14px;
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.24), transparent 40%),
      var(--ms-surface-1, rgba(255, 255, 255, 0.92));
    border: 1px solid var(--ms-border-soft, rgba(90, 72, 58, 0.14));
    border-radius: 999px;
    font-size: 11.5px;
    color: var(--ms-text-label, #5c5966);
    cursor: default;
    transition:
      border-color var(--ms-transition),
      color var(--ms-transition),
      box-shadow var(--ms-transition);
    box-shadow: var(--ms-shadow-1);
  }

  .chat-panel-empty-chip:hover {
    border-color: rgba(242, 101, 34, 0.22);
    color: var(--ms-accent-warm, #f26522);
    box-shadow: var(--ms-shadow-2);
  }

  .chat-panel-messages {
    display: flex;
    flex-direction: column;
    gap: 22px;
    padding-bottom: 12px;
    width: min(100%, 960px);
    align-self: center;
  }

  .compact-notice {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 16px;
    border-radius: 8px;
    background: var(--ms-surface-1, rgba(255, 255, 255, 0.92));
    border: 1px solid var(--ms-border-soft, rgba(90, 72, 58, 0.14));
    border-left: 3px solid var(--ms-accent-warm, #f26522);
    font-size: 0.85rem;
    color: var(--ms-text-label, #5c5966);
    width: min(100%, 960px);
    align-self: center;
    box-shadow: var(--ms-shadow-1);
  }

  .compact-notice-icon {
    font-size: 14px;
    color: var(--ms-accent-warm, #f26522);
    flex-shrink: 0;
  }

  .compact-notice-text {
    flex: 1;
    min-width: 0;
  }

  .chat-panel-error {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 14px;
    margin: 8px 0;
    background: color-mix(in srgb, var(--os-error, #ef4444) 12%, transparent);
    border: 1px solid var(--os-error, #ef4444);
    border-radius: 12px;
    color: var(--os-error, #ef4444);
    font-size: 13px;
    width: min(100%, 960px);
    align-self: center;
    box-shadow: var(--ms-shadow-1);
  }

  .chat-panel-error-icon {
    font-size: 14px;
    flex-shrink: 0;
  }

  .chat-panel-bottom-spacer {
    height: 14px;
    flex-shrink: 0;
  }

  .chat-panel-bottom-sentinel {
    width: 100%;
    height: 1px;
    flex-shrink: 0;
  }

  .chat-panel-scroll-btn {
    position: sticky;
    bottom: 12px;
    align-self: center;
    padding: 8px 18px;
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.14), transparent 40%),
      var(--ms-orange-gradient, linear-gradient(135deg, #F26522, #C2410C));
    color: #fff;
    border: none;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
    box-shadow: var(--ms-accent-shadow-lg, 0 16px 28px rgba(242, 101, 34, 0.22));
    transition:
      opacity var(--ms-transition),
      transform var(--ms-transition),
      box-shadow var(--ms-transition);
  }

  .chat-panel-scroll-btn:hover {
    opacity: 0.96;
    transform: translateY(-1px);
    box-shadow: var(--ms-accent-shadow-lg, 0 20px 30px rgba(242, 101, 34, 0.26));
  }

  .chat-panel-scroll-btn:focus-visible {
    outline: 2px solid var(--ms-orange, #F26522);
    outline-offset: 2px;
  }

  @media (max-width: 920px) {
    .chat-panel {
      padding: 18px 16px;
    }

    .chat-panel-messages,
    .chat-panel-error {
      width: 100%;
    }
  }
</style>
