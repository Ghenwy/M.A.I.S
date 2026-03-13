<script lang="ts">
  // MessageBubble: renders a single chat message (user or assistant).
  // - User: right-aligned, accent background.
  // - Assistant: left-aligned, surface background. Renders markdown-ish content
  //   (code fences -> CodeBlock, plain text -> text nodes, no innerHTML).
  // - Shows ToolTrace for each tool_use in the message.

  import type { Message } from '../domain/chat/Message';
  import CodeBlock from './CodeBlock.svelte';
  import ToolTrace from './ToolTrace.svelte';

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
  const hasTools = $derived((message.toolUses?.length ?? 0) > 0);
</script>

<div
  class="msg-bubble"
  class:msg-bubble--user={message.role === 'user'}
  class:msg-bubble--assistant={message.role === 'assistant'}
  role="article"
  aria-label="{message.role} message"
>
  <div class="msg-bubble-content">
    {#if message.role === 'assistant' && hasTools}
      {#each message.toolUses ?? [] as tool (tool.id)}
        <ToolTrace {tool} />
      {/each}
    {/if}

    {#if message.content}
      <div class="msg-bubble-text">
        {#each segments as seg, i (i)}
          {#if seg.kind === 'code'}
            <CodeBlock code={seg.code} language={seg.lang} />
          {:else}
            <span class="msg-bubble-plain">{seg.text}</span>
          {/if}
        {/each}
        {#if streaming && message.role === 'assistant'}
          <span class="msg-bubble-cursor" aria-hidden="true">|</span>
        {/if}
      </div>
    {:else if streaming && message.role === 'assistant'}
      <span class="msg-bubble-cursor" aria-hidden="true">|</span>
    {/if}
  </div>

  <div class="msg-bubble-meta">
    <time class="msg-bubble-time" datetime={new Date(message.timestamp).toISOString()}>
      {timestamp}
    </time>
  </div>
</div>

<style>
  .msg-bubble {
    display: flex;
    flex-direction: column;
    max-width: 82%;
    gap: 4px;
  }

  .msg-bubble--user {
    align-self: flex-end;
    align-items: flex-end;
  }

  .msg-bubble--assistant {
    align-self: flex-start;
    align-items: flex-start;
  }

  .msg-bubble-content {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 8px 12px;
    border-radius: 12px;
    font-size: 13px;
    line-height: 1.55;
    max-width: 100%;
    word-break: break-word;
  }

  .msg-bubble--user .msg-bubble-content {
    background: var(--os-accent);
    color: var(--os-text-inverse);
    border-bottom-right-radius: 4px;
  }

  .msg-bubble--assistant .msg-bubble-content {
    background: var(--os-surface);
    color: var(--os-text);
    border-bottom-left-radius: 4px;
    border: 1px solid var(--os-border);
  }

  .msg-bubble-text {
    white-space: pre-wrap;
    display: flex;
    flex-wrap: wrap;
    flex-direction: column;
    gap: 4px;
  }

  .msg-bubble-plain {
    white-space: pre-wrap;
  }

  .msg-bubble-cursor {
    display: inline-block;
    font-weight: 700;
    animation: cursor-blink 1s step-end infinite;
    color: var(--os-accent);
    margin-left: 1px;
  }

  @keyframes cursor-blink {
    0%, 100% { opacity: 1; }
    50% { opacity: 0; }
  }

  .msg-bubble-meta {
    padding: 0 2px;
  }

  .msg-bubble-time {
    font-size: 10px;
    color: var(--os-text-secondary, #888);
  }
</style>
