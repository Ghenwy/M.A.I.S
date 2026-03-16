<script lang="ts">
  import type {
    DispatchRenderBlock,
    Message,
    ToolGroup,
    ToolStatus,
  } from '../domain/chat/Message';
  import CodeBlock from './CodeBlock.svelte';
  import AgentDispatch from './AgentDispatch.svelte';
  import AgentRoster from './AgentRoster.svelte';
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

  interface MarkdownSection {
    kind: 'markdown';
    id: string;
    content: string;
  }

  interface RosterRow {
    index?: string;
    agent: string;
    domain: string;
    scope: string;
  }

  interface RosterSection {
    kind: 'roster';
    id: string;
    rows: RosterRow[];
    showIndex: boolean;
    indexLabel: string;
    domainLabel: string;
    scopeLabel: string;
  }

  type Segment = TextSegment | CodeSegment;
  type AssistantSection = MarkdownSection | RosterSection;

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

  function splitTableCells(line: string): string[] | null {
    const trimmed = line.trim();
    if (!trimmed.startsWith('|') || !trimmed.endsWith('|')) {
      return null;
    }

    const cells = trimmed
      .slice(1, -1)
      .split('|')
      .map((cell) => cell.trim());

    return cells.length >= 3 ? cells : null;
  }

  function isSeparatorLine(line: string, expectedCells: number): boolean {
    const cells = splitTableCells(line);
    if (!cells || cells.length !== expectedCells) {
      return false;
    }

    return cells.every((cell) => /^:?-{3,}:?$/.test(cell));
  }

  function normalizeRosterCell(value: string): string {
    return value
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/\*([^*]+)\*/g, '$1')
      .replace(/~~([^~]+)~~/g, '$1')
      .replace(/\[(.*?)\]\((.*?)\)/g, '$1')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function isRosterHeader(cells: string[]): boolean {
    if (cells.length !== 3 && cells.length !== 4) {
      return false;
    }

    const normalized = cells.map((cell) => normalizeRosterCell(cell).toLowerCase());
    const offset = cells.length === 4 ? 1 : 0;
    const agentLabel = normalized[offset];
    const domainLabel = normalized[offset + 1];
    const scopeLabel = normalized[offset + 2];

    if (cells.length === 4 && normalized[0] !== '#') {
      return false;
    }

    return (
      agentLabel === 'agente' &&
      /^(dominio|eje|area|área|foco)$/.test(domainLabel) &&
      /^(alcance|mision|misión|foco|scope)$/.test(scopeLabel)
    );
  }

  function parseAssistantSections(content: string, blockId: string): AssistantSection[] {
    const lines = content.split('\n');

    for (let index = 0; index < lines.length - 1; index += 1) {
      const headerCells = splitTableCells(lines[index]);
      if (!headerCells || !isRosterHeader(headerCells)) {
        continue;
      }

      if (!isSeparatorLine(lines[index + 1], headerCells.length)) {
        continue;
      }

      const showIndex = headerCells.length === 4;
      const rows: RosterRow[] = [];
      let cursor = index + 2;

      while (cursor < lines.length) {
        const rowCells = splitTableCells(lines[cursor]);
        if (!rowCells || rowCells.length !== headerCells.length) {
          break;
        }

        const offset = showIndex ? 1 : 0;
        const row: RosterRow = {
          agent: normalizeRosterCell(rowCells[offset]),
          domain: normalizeRosterCell(rowCells[offset + 1]),
          scope: normalizeRosterCell(rowCells[offset + 2]),
        };

        if (showIndex) {
          row.index = normalizeRosterCell(rowCells[0]);
        }

        if (row.agent && row.domain && row.scope) {
          rows.push(row);
        }

        cursor += 1;
      }

      if (rows.length === 0) {
        continue;
      }

      const before = lines.slice(0, index).join('\n').trimEnd();
      const after = lines.slice(cursor).join('\n').trimStart();
      const sections: AssistantSection[] = [];

      if (before.trim()) {
        sections.push({
          kind: 'markdown',
          id: `${blockId}-markdown-before`,
          content: before,
        });
      }

      sections.push({
        kind: 'roster',
        id: `${blockId}-roster`,
        rows,
        showIndex,
        indexLabel: showIndex ? normalizeRosterCell(headerCells[0]) : '#',
        domainLabel: normalizeRosterCell(headerCells[showIndex ? 2 : 1]) || 'Dominio',
        scopeLabel: normalizeRosterCell(headerCells[showIndex ? 3 : 2]) || 'Alcance',
      });

      if (after.trim()) {
        sections.push({
          kind: 'markdown',
          id: `${blockId}-markdown-after`,
          content: after,
        });
      }

      return sections;
    }

    return [
      {
        kind: 'markdown',
        id: `${blockId}-markdown`,
        content,
      },
    ];
  }

  const timestamp = $derived(relativeTime(message.timestamp));
  const userSegments = $derived(parseSegments(message.content));
  const renderBlocks = $derived(message.renderBlocks ?? []);
  const hasStructuredBlocks = $derived(renderBlocks.length > 0);
  const parsedTextSections = $derived.by(() => {
    const sections = new Map<string, AssistantSection[]>();
    for (const block of renderBlocks) {
      if (block.type === 'text' && block.content) {
        sections.set(block.id, parseAssistantSections(block.content, block.id));
      }
    }
    return sections;
  });
  const legacySections = $derived(
    !hasStructuredBlocks && message.role === 'assistant' && message.content
      ? parseAssistantSections(message.content, `legacy-${message.id}`)
      : [],
  );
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
  const lastMarkdownSectionId = $derived.by(() => {
    if (hasStructuredBlocks) {
      for (let index = renderBlocks.length - 1; index >= 0; index -= 1) {
        const block = renderBlocks[index];
        if (block?.type !== 'text') continue;
        const sections = parsedTextSections.get(block.id) ?? [];
        for (let sectionIndex = sections.length - 1; sectionIndex >= 0; sectionIndex -= 1) {
          const section = sections[sectionIndex];
          if (section?.kind === 'markdown') {
            return section.id;
          }
        }
      }
      return null;
    }

    for (let index = legacySections.length - 1; index >= 0; index -= 1) {
      const section = legacySections[index];
      if (section?.kind === 'markdown') {
        return section.id;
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
        <div class="msg-phase msg-phase--markdown">
          <div class="msg-bubble-content msg-bubble-content--md">
            <ThinkingIndicator />
          </div>
        </div>
      {:else if hasStructuredBlocks}
        {#each renderBlocks as block (block.type === 'text' ? block.id : block.dispatchId)}
          {#if block.type === 'text' && block.content}
            {@const sections = parsedTextSections.get(block.id) ?? []}
            {#each sections as section (section.id)}
              {#if section.kind === 'markdown'}
                <div class="msg-phase msg-phase--markdown">
                  <div class="msg-bubble-content msg-bubble-content--md">
                    <MarkdownBody content={section.content} />
                    {#if streaming && section.id === lastMarkdownSectionId}
                      <span class="msg-bubble-cursor" aria-hidden="true"></span>
                    {/if}
                  </div>
                </div>
              {:else}
                <div class="msg-phase msg-phase--roster">
                  <AgentRoster
                    rows={section.rows}
                    showIndex={section.showIndex}
                    indexLabel={section.indexLabel}
                    domainLabel={section.domainLabel}
                    scopeLabel={section.scopeLabel}
                  />
                </div>
              {/if}
            {/each}
          {:else if block.type === 'dispatch'}
            <div class="msg-phase msg-phase--dispatch">
              <AgentDispatch block={block} />
            </div>
          {/if}
        {/each}
      {:else}
        {#if message.content}
          {#each legacySections as section (section.id)}
            {#if section.kind === 'markdown'}
              <div class="msg-phase msg-phase--markdown">
                <div class="msg-bubble-content msg-bubble-content--md">
                  <MarkdownBody content={section.content} />
                  {#if streaming && !legacyAgentBlock && section.id === lastMarkdownSectionId}
                    <span class="msg-bubble-cursor" aria-hidden="true"></span>
                  {/if}
                </div>
              </div>
            {:else}
              <div class="msg-phase msg-phase--roster">
                <AgentRoster
                  rows={section.rows}
                  showIndex={section.showIndex}
                  indexLabel={section.indexLabel}
                  domainLabel={section.domainLabel}
                  scopeLabel={section.scopeLabel}
                />
              </div>
            {/if}
          {/each}
        {/if}

        {#if legacyAgentBlock}
          <div class="msg-phase msg-phase--dispatch">
            <AgentDispatch block={legacyAgentBlock} />
          </div>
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
                <span class="tool-chip-icon" aria-hidden="true">
                  <svg
                    viewBox="0 0 12 12"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.2"
                    width="10"
                    height="10"
                  >
                    <circle cx="6" cy="6" r="2.5" />
                    <path d="M6 1v1M6 10v1M1 6h1M10 6h1M2.5 2.5l.7.7M8.8 8.8l.7.7M2.5 9.5l.7-.7M8.8 3.2l.7-.7" />
                  </svg>
                </span>
                <span class="tool-chip-label">{group.displayName}</span>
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
      <div class="msg-phase msg-phase--markdown">
        <div class="msg-bubble-content msg-bubble-content--user">
          {#each userSegments as seg, i (i)}
            {#if seg.kind === 'code'}
              <CodeBlock code={seg.code} language={seg.lang} />
            {:else}
              <span class="msg-bubble-plain">{seg.text}</span>
            {/if}
          {/each}
        </div>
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
    align-items: flex-start;
    gap: 20px;
    animation: ms-enter-soft var(--ms-dur-base, 240ms) var(--ms-ease-standard, ease-out);
  }

  .msg-row--user {
    flex-direction: row-reverse;
  }

  .msg-row--assistant {
    flex-direction: row;
  }

  .msg-avatar {
    width: 30px;
    height: 30px;
    border-radius: 999px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    margin-top: 10px;
    border: 1px solid rgba(255, 255, 255, 0.28);
  }

  .msg-avatar--ai {
    background: var(--ms-orange-gradient, linear-gradient(135deg, #f37a3d, #c95114));
    box-shadow:
      0 10px 20px rgba(242, 101, 34, 0.20),
      inset 0 1px 0 rgba(255, 255, 255, 0.22);
  }

  .msg-bubble {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
  }

  .msg-row--assistant .msg-bubble {
    align-items: flex-start;
    max-width: min(87%, 874px);
  }

  .msg-row--user .msg-bubble {
    align-items: flex-end;
    max-width: min(92%, 920px);
  }

  .msg-phase {
    width: 100%;
  }

  .msg-phase--markdown + .msg-phase--dispatch {
    margin-top: 10px;
  }

  .msg-phase--dispatch + .msg-phase--roster {
    margin-top: 6px;
  }

  .msg-phase--dispatch + .msg-phase--markdown,
  .msg-phase--roster + .msg-phase--markdown {
    margin-top: 14px;
  }

  .msg-phase--markdown + .msg-phase--roster {
    margin-top: 10px;
  }

  .msg-bubble-content {
    padding: 14px 16px;
    border-radius: 18px;
    font-size: 14px;
    line-height: var(--ms-leading-body, 1.65);
    word-break: break-word;
    display: flex;
    flex-direction: column;
    gap: 8px;
    transition:
      border-color var(--ms-dur-base, 240ms) var(--ms-ease-standard, ease),
      box-shadow var(--ms-dur-base, 240ms) var(--ms-ease-standard, ease),
      background var(--ms-dur-base, 240ms) var(--ms-ease-standard, ease);
  }

  .msg-row--user .msg-bubble-content,
  .msg-bubble-content--user {
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.24), transparent 34%),
      var(--ms-bubble-user-bg, rgba(242, 101, 34, 0.08));
    border: 1px solid var(--ms-bubble-user-border, rgba(242, 101, 34, 0.24));
    color: var(--ms-bubble-user-text, #251710);
    border-bottom-right-radius: 8px;
    box-shadow: var(--ms-shadow-1);
  }

  .msg-row--assistant .msg-bubble-content {
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.20), transparent 34%),
      var(--ms-bubble-ai-bg, rgba(255, 255, 255, 0.92));
    border: 1px solid var(--ms-bubble-ai-border, rgba(90, 72, 58, 0.14));
    color: var(--ms-bubble-ai-text, #2a2931);
    border-bottom-left-radius: 8px;
    box-shadow: var(--ms-shadow-1);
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
    background: var(--ms-accent-warm, #f26522);
    border-radius: 1px;
    animation: ms-cursor-blink 1s step-end infinite;
    vertical-align: text-bottom;
    margin-left: 2px;
  }

  .tool-summary {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding: 2px 0 2px 2px;
  }

  .tool-chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 8px 5px 6px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.60);
    border: 1px solid var(--ms-border-soft, rgba(90, 72, 58, 0.14));
    color: var(--ms-text-label, #5c5966);
    font-size: 11px;
    white-space: nowrap;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.3);
  }

  .tool-chip-icon {
    width: 14px;
    height: 14px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: inherit;
  }

  .tool-chip-label {
    font-weight: 600;
    letter-spacing: 0.01em;
  }

  .tool-chip-count {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 22px;
    padding: 1px 5px;
    border-radius: 999px;
    background: rgba(0, 0, 0, 0.05);
    font-family: var(--ms-font-mono, ui-monospace, monospace);
    font-size: 10px;
    font-variant-numeric: tabular-nums;
    font-weight: 700;
  }

  .tool-chip--running {
    color: var(--ms-accent-warm, #f26522);
    border-color: rgba(242, 101, 34, 0.24);
    background: rgba(242, 101, 34, 0.08);
  }

  .tool-chip--done {
    color: var(--ms-success, #16924f);
    border-color: rgba(22, 146, 79, 0.22);
    background: rgba(22, 146, 79, 0.09);
  }

  .tool-chip--error {
    color: var(--ms-danger, #d93636);
    border-color: rgba(217, 54, 54, 0.22);
    background: rgba(217, 54, 54, 0.08);
  }

  .tool-chip-spin {
    display: inline-block;
    width: 9px;
    height: 9px;
    border: 1.5px solid currentColor;
    border-right-color: transparent;
    border-radius: 50%;
    animation: ms-rotate 0.75s linear infinite;
  }

  .tool-chip-check,
  .tool-chip-error {
    font-size: 10px;
    line-height: 1;
  }

  .msg-meta {
    padding-inline-start: 6px;
  }

  .msg-row--user .msg-meta {
    padding-inline-start: 0;
    padding-inline-end: 6px;
  }

  .msg-time {
    display: inline-block;
    font-size: 11px;
    line-height: 1;
    color: var(--ms-text-meta, #8c8896);
    letter-spacing: 0.01em;
  }

  @media (max-width: 920px) {
    .msg-row {
      gap: 10px;
    }

    .msg-row--assistant .msg-bubble,
    .msg-row--user .msg-bubble {
      max-width: 100%;
    }

    .msg-bubble-content {
      padding: 13px 14px;
    }
  }
</style>
