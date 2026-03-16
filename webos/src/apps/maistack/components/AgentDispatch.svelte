<script lang="ts">
  import { onDestroy } from 'svelte';
  import { cubicOut } from 'svelte/easing';
  import { slide } from 'svelte/transition';
  import type { DispatchRenderBlock, ToolGroup, ToolStatus, ToolUse } from '../domain/chat/Message';

  interface Props {
    block: DispatchRenderBlock;
  }

  const { block }: Props = $props();

  const agents = $derived(block.agents ?? []);
  const toolGroups = $derived(block.toolGroups ?? []);
  const hasRunningTools = $derived(toolGroups.some((group) => group.status === 'running'));
  const doneCount = $derived(
    agents.filter((tool) => tool.status === 'done' || tool.status === 'error' || tool.status === 'cancelled').length,
  );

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

  function formatElapsed(startedAt: number | undefined, finishedAt?: number): string {
    if (!startedAt) return '';
    const end = finishedAt ?? now;
    const sec = Math.max(0, Math.floor((end - startedAt) / 1000));
    if (sec < 60) return `${sec}s`;
    const min = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${min}m ${rem < 10 ? '0' : ''}${rem}s`;
  }

  function statusTone(status: ToolStatus): 'done' | 'error' | 'running' {
    if (status === 'done') return 'done';
    if (status === 'error' || status === 'cancelled') return 'error';
    return 'running';
  }

  function summaryLabel(status: ToolStatus, count: number): string {
    if (status === 'running') {
      return `${doneCount}/${count} — ejecutando`;
    }
    if (status === 'done') {
      return `${count} ${count === 1 ? 'agente completado' : 'agentes completados'}`;
    }
    return `${count} ${count === 1 ? 'agente finalizado' : 'agentes finalizados'}`;
  }

  function groupTone(group: ToolGroup): 'done' | 'error' | 'running' {
    return statusTone(group.status);
  }

  function agentName(tool: ToolUse): string {
    return tool.displayName ?? tool.rawName ?? tool.name ?? 'agent';
  }

  function agentSummary(tool: ToolUse): string {
    return tool.summary ?? '';
  }

  function progressWidth(tool: ToolUse): number {
    const status = tool.status ?? 'running';
    if (status === 'done' || status === 'error' || status === 'cancelled') {
      return 100;
    }

    const startedAt = tool.startedAt ?? block.startedAt;
    if (!startedAt) return 0;

    const elapsed = Math.max(0, now - startedAt);

    // Synthetic progress: ~1% every 1.5s, capped below completion until the real terminal event arrives.
    return Math.min(94, elapsed / 1500);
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
    }, 900);
  });
</script>

<div
  class="dispatch"
  class:dispatch--collapsed={block.collapsed}
  class:dispatch--completed-flash={completionPulse}
  role="region"
  aria-label="Agentes en ejecucion"
>
  <div
    class="dispatch-header"
    class:dispatch-header--done={statusTone(block.status) === 'done'}
    class:dispatch-header--celebrate={completionPulse}
  >
    <svg viewBox="0 0 12 12" fill="none" width="11" height="11" aria-hidden="true" class="dispatch-icon">
      <circle cx="6" cy="6" r="1.8" fill="currentColor"/>
      <circle cx="6" cy="1.4" r="1.1" fill="currentColor" opacity="0.85"/>
      <circle cx="1.3" cy="9.1" r="1.1" fill="currentColor" opacity="0.85"/>
      <circle cx="10.7" cy="9.1" r="1.1" fill="currentColor" opacity="0.85"/>
      <line x1="6" y1="4.8" x2="6" y2="2.5" stroke="currentColor" stroke-width="0.9" opacity="0.5"/>
      <line x1="4.5" y1="7.2" x2="2.4" y2="8.2" stroke="currentColor" stroke-width="0.9" opacity="0.5"/>
      <line x1="7.5" y1="7.2" x2="9.6" y2="8.2" stroke="currentColor" stroke-width="0.9" opacity="0.5"/>
    </svg>
    <span class="dispatch-title">
      {#if agents.length > 0}
        {summaryLabel(block.status, agents.length)}
      {:else}
        {toolGroups.some((group) => group.status === 'running') ? 'Tools en ejecucion' : 'Tools completados'}
      {/if}
    </span>
    <span class="dispatch-duration">
      {formatElapsed(block.startedAt, block.completedAt)}
    </span>
  </div>

  {#if !block.collapsed && agents.length > 0}
    <div
      class="dispatch-list-shell"
      transition:slide={{ duration: 360, easing: cubicOut }}
    >
      <div class="dispatch-list">
        {#each agents as tool (tool.id)}
          {@const tone = statusTone(tool.status ?? 'running')}
          <div class="dispatch-card" class:dispatch-card--done={tone === 'done'} class:dispatch-card--error={tone === 'error'}>
            <div class="dispatch-card-icon" aria-hidden="true">
              {#if tone === 'done'}
                <svg viewBox="0 0 14 14" fill="none" width="14" height="14" class="dispatch-tick">
                  <circle cx="7" cy="7" r="6" fill="#22c55e"/>
                  <path d="M4.5 7l2 2 3-3" stroke="white" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
              {:else if tone === 'error'}
                <svg viewBox="0 0 14 14" fill="none" width="14" height="14">
                  <circle cx="7" cy="7" r="6" fill="#ef4444"/>
                  <path d="M4.8 4.8l4.4 4.4M9.2 4.8L4.8 9.2" stroke="white" stroke-width="1.4" stroke-linecap="round"/>
                </svg>
              {:else}
                <span class="dispatch-spinner"></span>
              {/if}
            </div>
            <div class="dispatch-card-body">
              <div class="dispatch-card-row">
                <span class="dispatch-card-name">{agentName(tool)}</span>
                <span class="dispatch-card-elapsed">
                  {formatElapsed(tool.startedAt, tool.completedAt)}
                </span>
              </div>
              {#if agentSummary(tool)}
                <span class="dispatch-card-desc">{agentSummary(tool)}</span>
              {/if}
              <div class="dispatch-bar-track">
                <div
                  class="dispatch-bar-fill"
                  class:dispatch-bar-fill--running={tone === 'running'}
                  class:dispatch-bar-fill--done={tone === 'done'}
                  class:dispatch-bar-fill--error={tone === 'error'}
                  style:width={`${progressWidth(tool)}%`}
                ></div>
              </div>
            </div>
          </div>
        {/each}
      </div>
    </div>
  {/if}

  {#if toolGroups.length > 0}
    <div class="dispatch-tools" aria-label="Tool groups">
      {#each toolGroups as group (group.groupKey)}
        {@const tone = groupTone(group)}
        <span
          class="dispatch-tool-chip"
          class:dispatch-tool-chip--running={tone === 'running'}
          class:dispatch-tool-chip--done={tone === 'done'}
          class:dispatch-tool-chip--error={tone === 'error'}
        >
          <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.3"
               width="10" height="10" aria-hidden="true">
            <circle cx="6" cy="6" r="2.5"/>
            <path d="M6 1v1M6 10v1M1 6h1M10 6h1M2.5 2.5l.7.7M8.8 8.8l.7.7M2.5 9.5l.7-.7M8.8 3.2l.7-.7"/>
          </svg>
          <span>{group.displayName}</span>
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
      {/each}
    </div>
  {/if}
</div>

<style>
  .dispatch {
    border: 1px solid var(--ms-glass-border, rgba(255,255,255,0.6));
    border-radius: 10px;
    background: var(--ms-glass-surface, rgba(255,255,255,0.75));
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    overflow: hidden;
    margin: 2px 0 6px;
    box-shadow: 0 1px 4px rgba(0,0,0,0.06);
    transition: box-shadow 0.32s ease, border-color 0.32s ease, transform 0.32s ease;
  }

  .dispatch--collapsed {
    margin-top: 6px;
  }

  .dispatch--completed-flash {
    box-shadow:
      0 10px 24px rgba(34, 197, 94, 0.12),
      0 2px 10px rgba(34, 197, 94, 0.08);
  }

  .dispatch-header {
    position: relative;
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 10px;
    background: rgba(242, 101, 34, 0.07);
    border-bottom: 1px solid rgba(242, 101, 34, 0.12);
    color: var(--ms-orange, #F26522);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.02em;
    overflow: hidden;
    transition:
      background 0.36s ease,
      border-bottom-color 0.36s ease,
      color 0.36s ease,
      padding 0.28s ease;
  }

  .dispatch-header--done {
    background: rgba(34, 197, 94, 0.08);
    border-bottom-color: rgba(34, 197, 94, 0.2);
    color: var(--os-success, #22c55e);
  }

  .dispatch-header::after {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(
      110deg,
      transparent 0%,
      rgba(255, 255, 255, 0.16) 36%,
      rgba(255, 255, 255, 0.56) 50%,
      rgba(255, 255, 255, 0.16) 64%,
      transparent 100%
    );
    transform: translateX(-140%);
    opacity: 0;
    pointer-events: none;
  }

  .dispatch-header--celebrate::after {
    animation: ms-sheen 0.85s cubic-bezier(0.22, 1, 0.36, 1);
  }

  .dispatch-icon { flex-shrink: 0; }
  .dispatch-title { flex: 1; }

  .dispatch-duration {
    flex-shrink: 0;
    font-variant-numeric: tabular-nums;
    color: var(--ms-text-secondary, #71717A);
  }

  .dispatch-list {
    display: flex;
    flex-direction: column;
    padding: 4px;
    gap: 2px;
  }

  .dispatch-list-shell {
    overflow: hidden;
    transform-origin: top center;
    will-change: height, opacity, transform;
  }

  .dispatch-card {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 6px 8px;
    border-radius: 6px;
    background: rgba(255,255,255,0.5);
    border: 1px solid transparent;
    transition: background 0.4s ease, border-color 0.4s ease;
  }

  .dispatch-card--done {
    background: rgba(34, 197, 94, 0.07);
    border-color: rgba(34, 197, 94, 0.2);
  }

  .dispatch-card--error {
    background: rgba(239, 68, 68, 0.07);
    border-color: rgba(239, 68, 68, 0.18);
  }

  .dispatch-card-icon {
    flex-shrink: 0;
    width: 16px;
    height: 16px;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-top: 1px;
  }

  .dispatch-spinner {
    display: block;
    width: 13px;
    height: 13px;
    border-radius: 50%;
    border: 2px solid rgba(242, 101, 34, 0.2);
    border-top-color: var(--ms-orange, #F26522);
    animation: ms-spin 0.75s linear infinite;
  }

  @keyframes ms-spin {
    to { transform: rotate(360deg); }
  }

  .dispatch-tick {
    animation: ms-tick-pop 0.35s cubic-bezier(0.34, 1.56, 0.64, 1) 0.5s both;
  }

  @keyframes ms-tick-pop {
    0%   { transform: scale(0); opacity: 0; }
    60%  { transform: scale(1.15); opacity: 1; }
    100% { transform: scale(1); opacity: 1; }
  }

  @keyframes ms-sheen {
    0% {
      transform: translateX(-140%);
      opacity: 0;
    }
    20% {
      opacity: 0.9;
    }
    100% {
      transform: translateX(140%);
      opacity: 0;
    }
  }

  .dispatch-card-body {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
    flex: 1;
  }

  .dispatch-card-row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
  }

  .dispatch-card-name {
    font-size: 11.5px;
    font-weight: 600;
    color: var(--ms-text, #18181B);
    font-family: var(--ms-font-mono, 'JetBrains Mono', monospace);
  }

  .dispatch-card-elapsed {
    font-size: 10px;
    font-weight: 500;
    color: var(--ms-text-tertiary, #A1A1AA);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .dispatch-card-desc {
    font-size: 10.5px;
    color: var(--ms-text-secondary, #71717A);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .dispatch-bar-track {
    height: 3px;
    border-radius: 2px;
    background: rgba(0, 0, 0, 0.06);
    overflow: hidden;
    margin-top: 1px;
  }

  .dispatch-bar-fill {
    height: 100%;
    border-radius: 2px;
    transition: width 0.9s linear, background 0.25s ease;
  }

  .dispatch-bar-fill--running {
    background: linear-gradient(
      90deg,
      var(--ms-orange, #F26522),
      rgba(242, 101, 34, 0.5) 60%,
      var(--ms-orange, #F26522)
    );
    background-size: 200% 100%;
    animation: ms-shimmer 1.8s ease-in-out infinite;
  }

  .dispatch-bar-fill--done {
    background: #22c55e;
  }

  .dispatch-bar-fill--error {
    background: #ef4444;
  }

  @keyframes ms-shimmer {
    0%   { background-position: 200% 0; }
    100% { background-position: -200% 0; }
  }

  .dispatch-tools {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    padding: 0 8px 8px;
  }

  .dispatch-tool-chip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 3px 8px 3px 6px;
    border-radius: 999px;
    font-size: 10.5px;
    white-space: nowrap;
    border: 1px solid transparent;
  }

  .dispatch-tool-chip--running {
    background: rgba(242, 101, 34, 0.08);
    color: var(--ms-orange, #F26522);
    border-color: rgba(242, 101, 34, 0.18);
  }

  .dispatch-tool-chip--done {
    background: rgba(34, 197, 94, 0.08);
    color: #15803d;
    border-color: rgba(34, 197, 94, 0.18);
  }

  .dispatch-tool-chip--error {
    background: rgba(239, 68, 68, 0.08);
    color: #b91c1c;
    border-color: rgba(239, 68, 68, 0.18);
  }

  .dispatch-tool-count {
    font-weight: 700;
    font-size: 9.5px;
  }

  .dispatch-tool-spin {
    display: inline-block;
    width: 8px;
    height: 8px;
    border: 1.5px solid currentColor;
    border-right-color: transparent;
    border-radius: 50%;
    animation: ms-spin 0.7s linear infinite;
  }

  .dispatch-tool-check,
  .dispatch-tool-error {
    font-weight: 700;
    font-size: 10px;
  }
</style>
