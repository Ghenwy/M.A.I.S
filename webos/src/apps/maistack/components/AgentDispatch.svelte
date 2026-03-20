<script lang="ts">
  import { onDestroy } from 'svelte';
  import { cubicOut } from 'svelte/easing';
  import { spring } from 'svelte/motion';
  import { fly } from 'svelte/transition';
  import type { DispatchRenderBlock, ToolGroup } from '../domain/chat/Message';
  import { buildDispatchSummary, buildAgentState, statusTone } from '../domain/dispatch/AgentStatusTracker';
  import AgentStatusCard from './AgentStatusCard.svelte';
  import './agent-dispatch.css';

  const heightSpring = spring(0, { stiffness: 0.15, damping: 0.7 });
  let contentEl = $state<HTMLDivElement | undefined>(undefined);

  interface Props {
    block: DispatchRenderBlock;
  }

  const { block }: Props = $props();

  const agents = $derived(block.agents ?? []);
  const toolGroups = $derived(block.toolGroups ?? []);
  const hasRunningTools = $derived(toolGroups.some((group) => group.status === 'running'));
  const doneCount = $derived(agents.filter((tool) => tool.status === 'done' || tool.status === 'error' || tool.status === 'cancelled').length);

  let now = $state(Date.now());
  let completionPulse = $state(false);
  let completionPulseTimer: ReturnType<typeof setTimeout> | undefined;
  let lastCompletionKey = '';

  const ticker = setInterval(() => {
    if (block.status === 'running' || hasRunningTools) {
      now = Date.now();
    }
  }, 300);

  onDestroy(() => {
    clearInterval(ticker);
    if (completionPulseTimer) {
      clearTimeout(completionPulseTimer);
    }
  });

  const summary = $derived(buildDispatchSummary(block.status, agents.length, doneCount, hasRunningTools, block.startedAt, block.completedAt, now));

  function groupTone(group: ToolGroup): 'done' | 'error' | 'running' {
    return statusTone(group.status);
  }

  $effect(() => {
    const completionKey =
      block.collapsed && block.status === 'done'
        ? `${block.dispatchId}:${block.completedAt ?? 'open'}:${agents.length}`
        : '';

    if (!completionKey) {
      completionPulse = false;
      lastCompletionKey = '';
      return;
    }

    if (completionKey === lastCompletionKey) return;

    lastCompletionKey = completionKey;
    completionPulse = true;

    if (completionPulseTimer) {
      clearTimeout(completionPulseTimer);
    }

    completionPulseTimer = setTimeout(() => {
      completionPulse = false;
      completionPulseTimer = undefined;
    }, 920);
  });

  $effect(() => {
    if (!block.collapsed && agents.length > 0 && contentEl) {
      heightSpring.set(contentEl.scrollHeight);
    } else {
      heightSpring.set(0);
    }
  });
</script>

<div
  class="dispatch"
  class:dispatch--collapsed={block.collapsed}
  class:dispatch--completed-flash={completionPulse}
  role="region"
  aria-label="Agent dispatch"
>
  <div
    class="dispatch-header"
    class:dispatch-header--done={summary.tone === 'done'}
    class:dispatch-header--celebrate={completionPulse}
  >
    <div class="dispatch-header-main">
      <span class="dispatch-icon-shell" aria-hidden="true">
        <svg viewBox="0 0 12 12" fill="none" width="11" height="11" class="dispatch-icon">
          <circle cx="6" cy="6" r="1.8" fill="currentColor"/>
          <circle cx="6" cy="1.4" r="1.1" fill="currentColor" opacity="0.85"/>
          <circle cx="1.3" cy="9.1" r="1.1" fill="currentColor" opacity="0.85"/>
          <circle cx="10.7" cy="9.1" r="1.1" fill="currentColor" opacity="0.85"/>
          <line x1="6" y1="4.8" x2="6" y2="2.5" stroke="currentColor" stroke-width="0.9" opacity="0.45"/>
          <line
            x1="4.5"
            y1="7.2"
            x2="2.4"
            y2="8.2"
            stroke="currentColor"
            stroke-width="0.9"
            opacity="0.45"
          />
          <line
            x1="7.5"
            y1="7.2"
            x2="9.6"
            y2="8.2"
            stroke="currentColor"
            stroke-width="0.9"
            opacity="0.45"
          />
        </svg>
      </span>

      <div class="dispatch-copy">
        <span class="dispatch-kicker">{summary.kicker}</span>
        <span class="dispatch-title">{summary.title}</span>
      </div>
    </div>

    <span class="dispatch-duration">
      {summary.duration}
    </span>
  </div>

  {#if !block.collapsed && agents.length > 0}
    <div
      class="dispatch-list-shell"
      style="height: {$heightSpring}px; overflow: hidden;"
    >
      <div class="dispatch-list" bind:this={contentEl}>
        {#each agents as tool, idx (tool.id)}
          {@const agentState = buildAgentState(tool, block.startedAt, now)}
          <div transition:fly={{ y: 12, duration: 240, delay: Math.min(idx * 60, 360), easing: cubicOut }}>
            <AgentStatusCard {agentState} />
          </div>
        {/each}
      </div>
    </div>
  {/if}

  {#if toolGroups.length > 0}
    <div class="dispatch-tools" aria-label="Tool groups">
      {#each toolGroups as group (group.groupKey)}
        {@const tone = groupTone(group)}
        {#if group.toolKind === 'skill'}
          <span
            class="dispatch-tool-chip dispatch-tool-chip--skill"
            class:dispatch-tool-chip--running={tone === 'running'}
            class:dispatch-tool-chip--done={tone === 'done'}
            class:dispatch-tool-chip--error={tone === 'error'}
            title={group.displayName}
          >
            <span class="dispatch-tool-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="currentColor" width="10" height="10" aria-hidden="true">
                <path d="M13 2L4.5 13.5H11L10 22L19.5 10.5H13L13 2Z"/>
              </svg>
            </span>
            <span class="dispatch-tool-label">{group.displayName}</span>
            <span class="dispatch-tool-skill-badge">SKILL</span>
            {#if group.count > 1}
              <span class="dispatch-tool-count">x{group.count}</span>
            {/if}
            {#if tone === 'running'}
              <span class="dispatch-tool-spin" aria-hidden="true"></span>
            {:else if tone === 'done'}
              <span class="dispatch-tool-check" aria-hidden="true">&#10003;</span>
            {:else}
              <span class="dispatch-tool-error" aria-hidden="true">&#10005;</span>
            {/if}
          </span>
        {:else}
          <span
            class="dispatch-tool-chip"
            class:dispatch-tool-chip--running={tone === 'running'}
            class:dispatch-tool-chip--done={tone === 'done'}
            class:dispatch-tool-chip--error={tone === 'error'}
          >
            <span class="dispatch-tool-icon" aria-hidden="true">
              <svg
                viewBox="0 0 12 12"
                fill="none"
                stroke="currentColor"
                stroke-width="1.2"
                width="10"
                height="10"
              >
                <circle cx="6" cy="6" r="2.5"/>
                <path d="M6 1v1M6 10v1M1 6h1M10 6h1M2.5 2.5l.7.7M8.8 8.8l.7.7M2.5 9.5l.7-.7M8.8 3.2l.7-.7"/>
              </svg>
            </span>
            <span class="dispatch-tool-label">{group.displayName}</span>
            {#if group.count > 1}
              <span class="dispatch-tool-count">x{group.count}</span>
            {/if}
            {#if tone === 'running'}
              <span class="dispatch-tool-spin" aria-hidden="true"></span>
            {:else if tone === 'done'}
              <span class="dispatch-tool-check" aria-hidden="true">&#10003;</span>
            {:else}
              <span class="dispatch-tool-error" aria-hidden="true">&#10005;</span>
            {/if}
          </span>
        {/if}
      {/each}
    </div>
  {/if}
</div>
