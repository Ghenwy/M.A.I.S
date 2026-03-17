<script lang="ts">
  import type {
    DispatchRenderBlock,
    Message,
  } from '../domain/chat/Message';
  import {
    parseSegments,
    parseAssistantSections,
    type AssistantSection,
  } from '../domain/chat/MessageParser';
  import { deriveEditDiffPreviews, type EditDiffPreview } from '../domain/chat/EditDiff';
  import { deriveLegacyToolGroups, statusTone } from '../domain/chat/ToolGrouper';
  import { relativeTime } from '../domain/chat/TimeUtils';
  import CodeBlock from './CodeBlock.svelte';
  import EditDiffPreviewCard from './EditDiffPreview.svelte';
  import AgentDispatch from './AgentDispatch.svelte';
  import AgentRoster from './AgentRoster.svelte';
  import MarkdownBody from './MarkdownBody.svelte';
  import ThinkingIndicator from './ThinkingIndicator.svelte';
  import './message-bubble.css';

  interface Props {
    message: Message;
    streaming?: boolean;
    messageIndex?: number;
    onEditMessage?: (messageIndex: number, newContent: string) => void;
  }

  const { message, streaming = false, messageIndex, onEditMessage }: Props = $props();

  let editing = $state(false);
  let editText = $state('');

  const timestamp = $derived(relativeTime(message.timestamp));
  const userSegments = $derived(parseSegments(message.content));
  const renderBlocks = $derived(message.renderBlocks ?? []);
  const hasStructuredBlocks = $derived(renderBlocks.length > 0);
  const editDiffPreviews = $derived(deriveEditDiffPreviews(message.toolUses));

  const editDiffsByDispatchId = $derived.by(() => {
    const grouped = new Map<string, EditDiffPreview[]>();
    for (const diff of editDiffPreviews) {
      const key = diff.dispatchId ?? '__ungrouped__';
      const bucket = grouped.get(key) ?? [];
      bucket.push(diff);
      grouped.set(key, bucket);
    }
    return grouped;
  });

  const ungroupedEditDiffs = $derived(editDiffsByDispatchId.get('__ungrouped__') ?? []);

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

  function handleStartEdit(): void {
    editing = true;
    editText = message.content;
  }

  function handleCommitEdit(): void {
    if (onEditMessage && messageIndex !== undefined) {
      onEditMessage(messageIndex, editText);
    }
    editing = false;
  }

  function handleKeyDown(e: KeyboardEvent): void {
    if (e.key === 'Escape') {
      e.preventDefault();
      editing = false;
      editText = '';
    } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      handleCommitEdit();
    }
  }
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
            {@const blockDiffs = editDiffsByDispatchId.get(block.dispatchId) ?? []}
            {#if blockDiffs.length > 0}
              <div class="msg-phase msg-phase--diffs">
                {#each blockDiffs as diff (diff.id)}
                  <EditDiffPreviewCard {diff} />
                {/each}
              </div>
            {/if}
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
          {@const legacyDispatchDiffs = editDiffsByDispatchId.get(legacyAgentBlock.dispatchId) ?? []}
          {#if legacyDispatchDiffs.length > 0}
            <div class="msg-phase msg-phase--diffs">
              {#each legacyDispatchDiffs as diff (diff.id)}
                <EditDiffPreviewCard {diff} />
              {/each}
            </div>
          {/if}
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
          {#if ungroupedEditDiffs.length > 0}
            <div class="msg-phase msg-phase--diffs">
              {#each ungroupedEditDiffs as diff (diff.id)}
                <EditDiffPreviewCard {diff} />
              {/each}
            </div>
          {/if}
        {/if}
      {/if}
    {:else if message.content}
      {#if editing}
        <div class="msg-phase msg-phase--edit">
          <div class="msg-edit-container">
            <textarea
              class="msg-edit-textarea"
              bind:value={editText}
              onkeydown={handleKeyDown}
              aria-label="Edit message content"
            ></textarea>
            <div class="msg-edit-actions">
              <button
                class="msg-edit-btn msg-edit-btn--save"
                onclick={handleCommitEdit}
                aria-label="Save edited message"
              >
                Save
              </button>
              <button
                class="msg-edit-btn msg-edit-btn--cancel"
                onclick={() => (editing = false)}
                aria-label="Cancel editing"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      {:else}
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
    {/if}

    <div class="msg-meta">
      <time class="msg-time" datetime={new Date(message.timestamp).toISOString()}>
        {timestamp}
      </time>
      {#if message.role === 'user' && !streaming && !editing}
        <button
          class="msg-edit-icon-btn"
          onclick={handleStartEdit}
          aria-label="Edit message"
          title="Edit message"
        >
          <svg viewBox="0 0 16 16" fill="none" width="14" height="14" stroke="currentColor" stroke-width="1.4">
            <path d="M11.333 2L14 4.667M2 14h2.667l8-8-2.667-2.667z" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>
      {/if}
    </div>
  </div>
</div>
