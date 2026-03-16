<script lang="ts">
  import type {
    DispatchRenderBlock,
    Message,
    ToolGroup,
    ToolStatus,
  } from '../domain/chat/Message';
  import CodeBlock from './CodeBlock.svelte';
  import AgentDispatch from './AgentDispatch.svelte';
  import MarkdownBody from './MarkdownBody.svelte';
  import ThinkingIndicator from './ThinkingIndicator.svelte';

  interface Props {
    message: Message;
    streaming?: boolean;
  }

  const { message, streaming = false }: Props = $props();

  interface TextSegment {
    kind: 'text';
    text: string;
  }

  interface CodeSegment {
    kind: 'code';
    lang: string;
    code: string;
  }

  type Segment = TextSegment | CodeSegment;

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

  function parseSegments(content: string): Segment[] {
    const segments: Segment[] = [];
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

  function deriveLegacyToolGroups(message: Message): ToolGroup[] {
    const tools = (message.toolUses ?? []).filter((tool) => (tool.kind ?? 'tool') !== 'agent');
    const groups = new Map<string, ToolGroup>();

    for (const tool of tools) {
      const key = tool.groupKey ?? tool.rawName ?? tool.name;
      const status = tool.status ?? (tool.result !== undefined ? 'done' : 'running');
      const existing = groups.get(key);

      if (!existing) {
        groups.set(key, {
          groupKey: key,
          displayName: tool.displayName ?? tool.rawName ?? tool.name,
          count: 1,
          runningCount: status === 'running' ? 1 : 0,
          doneCount: status === 'done' ? 1 : 0,
          errorCount: status === 'error' ? 1 : 0,
          cancelledCount: status === 'cancelled' ? 1 : 0,
          status,
          toolIds: [tool.id],
        });
        continue;
      }

      existing.count += 1;
      existing.runningCount += status === 'running' ? 1 : 0;
      existing.doneCount += status === 'done' ? 1 : 0;
      existing.errorCount += status === 'error' ? 1 : 0;
      existing.cancelledCount += status === 'cancelled' ? 1 : 0;
      existing.toolIds.push(tool.id);

      if (existing.runningCount > 0) {
        existing.status = 'running';
      } else if (existing.errorCount > 0) {
        existing.status = 'error';
      } else if (existing.cancelledCount > 0) {
        existing.status = 'cancelled';
      } else {
        existing.status = 'done';
      }
    }

    return Array.from(groups.values());
  }

  function statusTone(status: ToolStatus): 'running' | 'done' | 'error' {
    if (status === 'done') return 'done';
    if (status === 'error' || status === 'cancelled') return 'error';
    return 'running';
  }

  const timestamp = $derived(relativeTime(message.timestamp));
  const userSegments = $derived(parseSegments(message.content));
  const renderBlocks = $derived(message.renderBlocks ?? []);
  const hasStructuredBlocks = $derived(renderBlocks.length > 0);
  const legacyAgentBlock = $derived(
    (message.toolUses ?? []).find((tool) => (tool.kind ?? 'tool') === 'agent')
      ? {
          type: 'dispatch' as const,
          dispatchId: `legacy-${message.id}`,
          status: (message.toolUses ?? []).some((tool) => (tool.kind ?? 'tool') === 'agent' && (tool.status ?? 'running') === 'running')
            ? 'running'
            : (message.toolUses ?? []).some((tool) => (tool.kind ?? 'tool') === 'agent' && (tool.status ?? 'running') === 'error')
              ? 'error'
              : 'done',
          startedAt: Math.min(
            ...(message.toolUses ?? [])
              .filter((tool) => (tool.kind ?? 'tool') === 'agent')
              .map((tool) => tool.startedAt ?? message.timestamp),
          ),
          completedAt: undefined,
          collapsed: false,
          agents: (message.toolUses ?? []).filter((tool) => (tool.kind ?? 'tool') === 'agent'),
          toolGroups: deriveLegacyToolGroups(message),
        } satisfies DispatchRenderBlock
      : null,
  );
  const legacyToolGroups = $derived(deriveLegacyToolGroups(message));
  const lastTextBlockId = $derived.by(() => {
    if (!hasStructuredBlocks) return null;
    for (let index = renderBlocks.length - 1; index >= 0; index -= 1) {
      const block = renderBlocks[index];
      if (block?.type === 'text') {
        return block.id;
      }
    }
    return null;
  });
</script>

<div
  class="msg-row message-bubble"
  class:msg-row--user={message.role === 'user'}
  class:msg-row--assistant={message.role === 'assistant'}
  data-role={message.role}
  role="article"
  aria-label="{message.role} message"
>
  {#if message.role === 'assistant'}
    <div class="msg-avatar msg-avatar--ai" aria-hidden="true">
      <svg viewBox="0 0 16 16" fill="none" width="14" height="14">
        <path
          d="M3 12V4l5 5.5L13 4v8"
          stroke="white"
          stroke-width="1.6"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </div>
  {/if}

  <div class="msg-bubble">
    {#if message.role === 'assistant'}
      {#if streaming && !message.content && !hasStructuredBlocks && !legacyAgentBlock}
        <div class="msg-bubble-content msg-bubble-content--md">
          <ThinkingIndicator />
        </div>
      {:else if hasStructuredBlocks}
        {#each renderBlocks as block (block.type === 'text' ? block.id : block.dispatchId)}
          {#if block.type === 'text' && block.content}
            <div class="msg-bubble-content msg-bubble-content--md">
              <MarkdownBody content={block.content} />
              {#if streaming && block.id === lastTextBlockId}
                <span class="msg-bubble-cursor" aria-hidden="true"></span>
              {/if}
            </div>
          {:else if block.type === 'dispatch'}
            <AgentDispatch block={block} />
          {/if}
        {/each}
      {:else}
        {#if message.content}
          <div class="msg-bubble-content msg-bubble-content--md">
            <MarkdownBody content={message.content} />
            {#if streaming && !legacyAgentBlock}
              <span class="msg-bubble-cursor" aria-hidden="true"></span>
            {/if}
          </div>
        {/if}

        {#if legacyAgentBlock}
          <AgentDispatch block={legacyAgentBlock} />
        {:else if legacyToolGroups.length > 0}
          <div class="tool-summary" aria-label="Tools used">
            {#each legacyToolGroups as group (group.groupKey)}
              {@const tone = statusTone(group.status)}
              <span
                class="tool-chip"
                class:tool-chip--running={tone === 'running'}
                class:tool-chip--done={tone === 'done'}
                class:tool-chip--error={tone === 'error'}
              >
                <svg
                  viewBox="0 0 12 12"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.3"
                  width="10"
                  height="10"
                  aria-hidden="true"
                >
                  <circle cx="6" cy="6" r="2.5" />
                  <path d="M6 1v1M6 10v1M1 6h1M10 6h1M2.5 2.5l.7.7M8.8 8.8l.7.7M2.5 9.5l.7-.7M8.8 3.2l.7-.7" />
                </svg>
                <span>{group.displayName}</span>
                {#if group.count > 1}
                  <span class="tool-chip-count">x{group.count}</span>
                {/if}
                {#if tone === 'running'}
                  <span class="tool-chip-spin" aria-hidden="true"></span>
                {:else if tone === 'done'}
                  <span class="tool-chip-check" aria-hidden="true">&#10003;</span>
                {:else}
                  <span class="tool-chip-error" aria-hidden="true">&#10005;</span>
                {/if}
              </span>
            {/each}
          </div>
        {/if}
      {/if}
    {:else if message.content}
      <div class="msg-bubble-content">
        {#each userSegments as seg, i (i)}
          {#if seg.kind === 'code'}
            <CodeBlock code={seg.code} language={seg.lang} />
          {:else}
            <span class="msg-bubble-plain">{seg.text}</span>
          {/if}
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

  .msg-avatar {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    margin-bottom: 18px;
  }

  .msg-avatar--ai {
    background: var(--ms-orange-gradient, linear-gradient(135deg, #F26522, #C2410C));
    box-shadow: 0 2px 6px rgba(242, 101, 34, 0.3);
  }

  .msg-bubble {
    display: flex;
    flex-direction: column;
    gap: 6px;
    max-width: 75%;
  }

  .msg-row--user .msg-bubble {
    align-items: flex-end;
  }

  .msg-row--assistant .msg-bubble {
    align-items: flex-start;
  }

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

  .msg-bubble-content--md {
    gap: 0;
  }

  .msg-bubble-plain {
    white-space: pre-wrap;
    display: block;
  }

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

  .tool-chip--running {
    border-color: rgba(242, 101, 34, 0.3);
    color: var(--ms-orange, #F26522);
  }

  .tool-chip--done {
    border-color: rgba(34, 197, 94, 0.3);
    color: var(--os-success, #22c55e);
  }

  .tool-chip--error {
    border-color: rgba(239, 68, 68, 0.3);
    color: var(--os-error, #ef4444);
  }

  .tool-chip-count {
    font-size: 9.5px;
    font-weight: 600;
  }

  .tool-chip-spin {
    display: inline-block;
    width: 8px;
    height: 8px;
    border: 1.5px solid rgba(242, 101, 34, 0.3);
    border-top-color: currentColor;
    border-radius: 50%;
    animation: ms-spin 0.75s linear infinite;
  }

  .tool-chip-check,
  .tool-chip-error {
    font-size: 10px;
    line-height: 1;
  }

  .msg-meta {
    padding: 0 4px;
  }

  .msg-time {
    font-size: 10px;
    color: var(--ms-text-tertiary, #A1A1AA);
  }
</style>
