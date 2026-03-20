<script lang="ts">
  import type {
    DispatchRenderBlock,
    Message,
  } from '../domain/chat/Message';
  import {
    parseSegments,
    parseAssistantSections,
  } from '../domain/chat/MessageParser';
  import { deriveEditDiffPreviews, type EditDiffPreview } from '../domain/chat/EditDiff';
  import { deriveLegacyToolGroups } from '../domain/chat/ToolGrouper';
  import { relativeTime } from '../domain/chat/TimeUtils';
  import CodeBlock from './CodeBlock.svelte';
  import EditDiffGroup from './EditDiffGroup.svelte';
  import AgentDispatch from './AgentDispatch.svelte';
  import ThinkingIndicator from './ThinkingIndicator.svelte';
  import BubbleSectionRenderer from './BubbleSectionRenderer.svelte';
  import BubbleToolTraces from './BubbleToolTraces.svelte';
  import BubbleToolChips from './BubbleToolChips.svelte';
  import { reveal } from '../utils/reveal';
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

  /** Plain tool uses: not agents, not dispatched, not edit-related diffs. For ToolTrace display. */
  const editDiffToolIds = $derived(new Set(editDiffPreviews.map((d) => d.id)));
  const plainToolUses = $derived(
    (message.toolUses ?? []).filter(
      (t) => (t.kind ?? 'tool') !== 'agent' && !editDiffToolIds.has(t.id) && !t.dispatchId,
    ),
  );

  const parsedTextSections = $derived.by(() => {
    const sections = new Map<string, ReturnType<typeof parseAssistantSections>>();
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
  class="msg-row message-bubble message-reveal"
  class:msg-row--user={message.role === 'user'}
  class:msg-row--assistant={message.role === 'assistant'}
  data-role={message.role}
  role="article"
  aria-label="{message.role} message"
  use:reveal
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
              <BubbleSectionRenderer
                {section}
                showCursor={streaming && section.id === lastMarkdownSectionId}
              />
            {/each}
          {:else if block.type === 'dispatch'}
            <div class="msg-phase msg-phase--dispatch">
              <AgentDispatch block={block} />
            </div>
            {@const blockDiffs = editDiffsByDispatchId.get(block.dispatchId) ?? []}
            {#if blockDiffs.length > 0}
              <div class="msg-phase msg-phase--diffs">
                <EditDiffGroup diffs={blockDiffs} />
              </div>
            {/if}
          {/if}
        {/each}
        <BubbleToolTraces tools={plainToolUses} />
      {:else}
        {#if message.content}
          {#each legacySections as section (section.id)}
            <BubbleSectionRenderer
              {section}
              showCursor={streaming && !legacyAgentBlock && section.id === lastMarkdownSectionId}
            />
          {/each}
        {/if}

        {#if legacyAgentBlock}
          <div class="msg-phase msg-phase--dispatch">
            <AgentDispatch block={legacyAgentBlock} />
          </div>
          {@const legacyDispatchDiffs = editDiffsByDispatchId.get(legacyAgentBlock.dispatchId) ?? []}
          {#if legacyDispatchDiffs.length > 0}
            <div class="msg-phase msg-phase--diffs">
              <EditDiffGroup diffs={legacyDispatchDiffs} />
            </div>
          {/if}
        {:else if legacyToolGroups.length > 0}
          <BubbleToolChips toolGroups={legacyToolGroups} />
          {#if ungroupedEditDiffs.length > 0}
            <div class="msg-phase msg-phase--diffs">
              <EditDiffGroup diffs={ungroupedEditDiffs} />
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
