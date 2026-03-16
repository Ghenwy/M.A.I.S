<script lang="ts">
  // MessageBubble: renders a single chat message (user or assistant).
  // - User: right-aligned, orange-light. parseSegments handles code fences.
  // - Assistant: left-aligned. MarkdownBody renders full GFM Markdown (tables,
  //   headings, bold, lists, blockquotes, inline code) via marked + DOMPurify.
  // - Shows grouped ToolSummary chips (not one line per call) for non-Agent tools.

  import type { Message } from '../domain/chat/Message';
  import CodeBlock from './CodeBlock.svelte';
  import AgentDispatch from './AgentDispatch.svelte';
  import MarkdownBody from './MarkdownBody.svelte';
  import ThinkingIndicator from './ThinkingIndicator.svelte';

  interface Props {
    message: Message;
    // Optional: when true the last assistant message shows a blinking cursor
    streaming?: boolean;
  }

  const { message, streaming = false }: Props = $props();

  // Relative timestamp (e.g., "2 min ago", "just now")
  function relativeTime(ts: number): string {
    const diffMs = Date.now() - ts;
    const diffSec = Math.floor(diffMs / 1000);
    if (diffSec < 10) return 'just now';
    if (diffSec < 60) return `${diffSec}s ago`;
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin} min ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDay = Math.floor(diffHr / 24);
    return `${diffDay}d ago`;
  }

  const timestamp = $derived(relativeTime(message.timestamp));

  // Split message content into segments: plain text blocks and fenced code blocks.
  interface TextSegment { kind: 'text'; text: string }
  interface CodeSegment { kind: 'code'; lang: string; code: string }
  type Segment = TextSegment | CodeSegment;

  function parseSegments(content: string): Segment[] {
    const segments: Segment[] = [];
    // Match ```lang\n...``` fences
    const fence = /```(\w*)\n([\s\S]*?)```/g;
    let last = 0;

    for (const match of content.matchAll(fence)) {
      const start = match.index ?? 0;
      if (start > last) {
        segments.push({ kind: 'text', text: content.slice(last, start) });
      }
      segments.push({ kind: 'code', lang: match[1] ?? '', code: match[2] ?? '' });
      last = start + match[0].length;
    }

    if (last < content.length) {
      segments.push({ kind: 'text', text: content.slice(last) });
    }

    return segments;
  }

  const segments = $derived(parseSegments(message.content));
  const agentTools = $derived((message.toolUses ?? []).filter((t) => t.name === 'Agent'));
  const otherTools = $derived((message.toolUses ?? []).filter((t) => t.name !== 'Agent'));

  // Group non-Agent tools by name with count and completion tracking.
  interface ToolGroup { name: string; count: number; done: number }

  const toolGroups = $derived(
    otherTools.reduce<ToolGroup[]>((acc, t) => {
      const existing = acc.find((g) => g.name === t.name);
      if (existing) {
        existing.count++;
        if (t.result !== undefined) existing.done++;
      } else {
        acc.push({ name: t.name, count: 1, done: t.result !== undefined ? 1 : 0 });
      }
      return acc;
    }, [])
  );
</script>

<div
  class="msg-row message-bubble"
  class:msg-row--user={message.role === 'user'}
  class:msg-row--assistant={message.role === 'assistant'}
  data-role={message.role}
  role="article"
  aria-label="{message.role} message"
>
  <!-- Avatar (only for assistant) -->
  {#if message.role === 'assistant'}
    <div class="msg-avatar msg-avatar--ai" aria-hidden="true">
      <svg viewBox="0 0 16 16" fill="none" width="14" height="14">
        <path d="M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13z" fill="url(#ai-grad)" opacity="0.9"/>
        <path d="M5.5 7.5h5M8 5v5" stroke="white" stroke-width="1.5" stroke-linecap="round"/>
        <defs>
          <linearGradient id="ai-grad" x1="1.5" y1="1.5" x2="14.5" y2="14.5" gradientUnits="userSpaceOnUse">
            <stop stop-color="#F26522"/>
            <stop offset="1" stop-color="#C2410C"/>
          </linearGradient>
        </defs>
      </svg>
    </div>
  {/if}

  <div class="msg-bubble">
    <!-- 1. CONTENT FIRST (MarkdownBody / ThinkingIndicator) -->
    {#if message.role === 'assistant'}
      <!-- Assistant: full Markdown rendering via MarkdownBody (marked + DOMPurify).
           ThinkingIndicator only when no content AND no Agent tools yet. -->
      <div class="msg-bubble-content msg-bubble-content--md">
        {#if streaming && !message.content && agentTools.length === 0}
          <ThinkingIndicator />
        {:else}
          {#if message.content}
            <MarkdownBody content={message.content} />
          {/if}
          {#if streaming}
            <span class="msg-bubble-cursor" aria-hidden="true"></span>
          {/if}
        {/if}
      </div>
    {:else}
      <!-- User: code-fence extraction + plain text (no Markdown injection risk) -->
      {#if message.content}
        <div class="msg-bubble-content">
          {#each segments as seg, i (i)}
            {#if seg.kind === 'code'}
              <CodeBlock code={seg.code} language={seg.lang} />
            {:else}
              <span class="msg-bubble-plain">{seg.text}</span>
            {/if}
          {/each}
        </div>
      {/if}
    {/if}

    <!-- 2. AGENT DISPATCH — after text -->
    {#if message.role === 'assistant' && agentTools.length > 0}
      <AgentDispatch tools={agentTools} />
    {/if}

    <!-- 3. TOOL SUMMARY — grouped chips, after AgentDispatch -->
    {#if message.role === 'assistant' && toolGroups.length > 0}
      <div class="tool-summary" aria-label="Tools used">
        {#each toolGroups as group (group.name)}
          <span class="tool-chip" class:tool-chip--pending={group.done < group.count}>
            <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.3"
                 width="10" height="10" aria-hidden="true">
              <circle cx="6" cy="6" r="2.5"/>
              <path d="M6 1v1M6 10v1M1 6h1M10 6h1M2.5 2.5l.7.7M8.8 8.8l.7.7M2.5 9.5l.7-.7M8.8 3.2l.7-.7"/>
            </svg>
            {group.name}
            {#if group.count > 1}<span class="tool-chip-count">x{group.count}</span>{/if}
            {#if group.done < group.count}
              <span class="tool-chip-spin" aria-hidden="true"></span>
            {/if}
          </span>
        {/each}
      </div>
    {/if}

    <div class="msg-meta">
      <time class="msg-time" datetime={new Date(message.timestamp).toISOString()}>
        {timestamp}
      </time>
    </div>
  </div>
</div>

<style>
  .msg-row {
    display: flex;
    align-items: flex-end;
    gap: 8px;
    animation: ms-fade-in 0.2s ease-out;
  }

  .msg-row--user {
    flex-direction: row-reverse;
  }

  .msg-row--assistant {
    flex-direction: row;
  }

  /* Avatar */
  .msg-avatar {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    margin-bottom: 18px; /* align with bubble bottom above meta */
  }

  .msg-avatar--ai {
    background: var(--ms-orange-gradient, linear-gradient(135deg, #F26522, #C2410C));
    box-shadow: 0 2px 6px rgba(242, 101, 34, 0.3);
  }

  /* Bubble container */
  .msg-bubble {
    display: flex;
    flex-direction: column;
    gap: 3px;
    max-width: 75%;
  }

  .msg-row--user .msg-bubble {
    align-items: flex-end;
  }

  .msg-row--assistant .msg-bubble {
    align-items: flex-start;
  }

  /* Bubble content */
  .msg-bubble-content {
    padding: 10px 14px;
    border-radius: 16px;
    font-size: 13px;
    line-height: 1.6;
    word-break: break-word;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .msg-row--user .msg-bubble-content {
    background: var(--ms-bubble-user-bg, #FFF3ED);
    border: 1px solid var(--ms-bubble-user-border, rgba(242, 101, 34, 0.25));
    color: var(--ms-bubble-user-text, #1A1A1A);
    border-bottom-right-radius: 5px;
    box-shadow: var(--ms-shadow-message, 0 1px 3px rgba(0,0,0,0.07));
  }

  .msg-row--assistant .msg-bubble-content {
    background: var(--ms-glass-surface, rgba(255,255,255,0.80));
    backdrop-filter: var(--ms-glass-blur-sm, blur(8px));
    -webkit-backdrop-filter: var(--ms-glass-blur-sm, blur(8px));
    border: 1px solid var(--ms-glass-border, rgba(255,255,255,0.6));
    color: var(--ms-bubble-ai-text, #18181B);
    border-bottom-left-radius: 5px;
    box-shadow: 2px 2px 8px rgba(0,0,0,0.06), -1px -1px 4px rgba(255,255,255,0.9);
  }

  /* Markdown-mode bubble: MarkdownBody manages internal spacing via its own CSS. */
  .msg-bubble-content--md {
    gap: 0;
  }

  .msg-bubble-plain {
    white-space: pre-wrap;
    display: block;
  }

  /* Cursor */
  .msg-bubble-cursor {
    display: inline-block;
    width: 2px;
    height: 14px;
    background: var(--ms-orange, #F26522);
    border-radius: 1px;
    animation: ms-cursor-blink 1s step-end infinite;
    vertical-align: text-bottom;
    margin-left: 2px;
  }

  /* Tool summary — grouped chips replace individual ToolTrace lines */
  .tool-summary {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    padding: 4px 0 2px;
  }

  .tool-chip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 7px 2px 5px;
    background: var(--ms-surface-alt, #F4F4F5);
    border: 1px solid var(--ms-code-border, #D4D4D8);
    border-radius: 10px;
    font-size: 10.5px;
    color: var(--ms-text-secondary, #71717A);
    white-space: nowrap;
  }

  .tool-chip--pending {
    border-color: rgba(242, 101, 34, 0.3);
    color: var(--ms-orange, #F26522);
  }

  .tool-chip-count {
    font-size: 9.5px;
    font-weight: 600;
    color: var(--ms-orange, #F26522);
  }

  .tool-chip-spin {
    display: inline-block;
    width: 8px;
    height: 8px;
    border: 1.5px solid rgba(242, 101, 34, 0.3);
    border-top-color: var(--ms-orange, #F26522);
    border-radius: 50%;
    animation: ms-spin 0.75s linear infinite;
  }

  /* Meta */
  .msg-meta {
    padding: 0 4px;
  }

  .msg-time {
    font-size: 10px;
    color: var(--ms-text-tertiary, #A1A1AA);
  }
</style>
