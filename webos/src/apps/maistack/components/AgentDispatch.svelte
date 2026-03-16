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

  function summaryKicker(status: ToolStatus): string {
    if (status === 'running') return 'Agent dispatch';
    if (status === 'done') return 'Dispatch resolved';
    return 'Dispatch closed';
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
    }, 920);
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
    class:dispatch-header--done={statusTone(block.status) === 'done'}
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
          <line x1="4.5" y1="7.2" x2="2.4" y2="8.2" stroke="currentColor" stroke-width="0.9" opacity="0.45"/>
          <line x1="7.5" y1="7.2" x2="9.6" y2="8.2" stroke="currentColor" stroke-width="0.9" opacity="0.45"/>
        </svg>
      </span>

      <div class="dispatch-copy">
        <span class="dispatch-kicker">{summaryKicker(block.status)}</span>
        <span class="dispatch-title">
          {#if agents.length > 0}
            {summaryLabel(block.status, agents.length)}
          {:else}
            {toolGroups.some((group) => group.status === 'running') ? 'Tools en ejecucion' : 'Tools completados'}
          {/if}
        </span>
      </div>
    </div>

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
          <div
            class="dispatch-card"
            class:dispatch-card--done={tone === 'done'}
            class:dispatch-card--error={tone === 'error'}
          >
            <div class="dispatch-card-icon" aria-hidden="true">
              {#if tone === 'done'}
                <svg viewBox="0 0 14 14" fill="none" width="14" height="14" class="dispatch-tick">
                  <circle cx="7" cy="7" r="6" fill="currentColor"/>
                  <path d="M4.5 7l2 2 3-3" stroke="white" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
              {:else if tone === 'error'}
                <svg viewBox="0 0 14 14" fill="none" width="14" height="14" class="dispatch-cross">
                  <circle cx="7" cy="7" r="6" fill="currentColor"/>
                  <path d="M4.8 4.8l4.4 4.4M9.2 4.8L4.8 9.2" stroke="white" stroke-width="1.4" stroke-linecap="round"/>
                </svg>
              {:else}
                <span class="dispatch-spinner"></span>
              {/if}
            </div>

            <div class="dispatch-card-body">
              <div class="dispatch-card-row">
                <div class="dispatch-card-copy">
                  <span class="dispatch-card-name">{agentName(tool)}</span>
                  {#if agentSummary(tool)}
                    <span class="dispatch-card-desc">{agentSummary(tool)}</span>
                  {/if}
                </div>

                <span class="dispatch-card-elapsed">
                  {formatElapsed(tool.startedAt, tool.completedAt)}
                </span>
              </div>

              <div class="dispatch-bar-track">
                <div
                  class="dispatch-bar-fill"
                  class:dispatch-bar-fill--running={tone === 'running'}
                  class:dispatch-bar-fill--done={tone === 'done'}
                  class:dispatch-bar-fill--error={tone === 'error'}
                  style:width={`${progressWidth(tool)}%`}
                >
                  <span class="dispatch-bar-glow" aria-hidden="true"></span>
                </div>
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
          <span class="dispatch-tool-icon" aria-hidden="true">
            <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.2" width="10" height="10">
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
      {/each}
    </div>
  {/if}
</div>

<style>
  .dispatch {
    position: relative;
    overflow: hidden;
    border-radius: 20px;
    border: 1px solid var(--ms-border-strong, rgba(90, 72, 58, 0.24));
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.24), transparent 26%),
      var(--ms-surface-2, rgba(255, 249, 243, 0.97));
    box-shadow: var(--ms-shadow-2);
    transition:
      box-shadow var(--ms-dur-slow, 380ms) var(--ms-ease-standard, ease),
      border-color var(--ms-dur-base, 240ms) var(--ms-ease-standard, ease),
      transform var(--ms-dur-base, 240ms) var(--ms-ease-standard, ease);
  }

  .dispatch::before {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    pointer-events: none;
    box-shadow: inset 0 1px 0 var(--ms-surface-ring, rgba(255, 255, 255, 0.64));
  }

  .dispatch--collapsed {
    margin-top: 6px;
  }

  .dispatch--completed-flash {
    box-shadow:
      0 0 0 1px rgba(22, 146, 79, 0.12),
      0 18px 44px rgba(22, 146, 79, 0.12),
      0 6px 18px rgba(22, 146, 79, 0.08);
    transform: translateY(-1px);
  }

  .dispatch-header {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 14px 16px 13px;
    border-bottom: 1px solid rgba(242, 101, 34, 0.12);
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.18), transparent 48%),
      rgba(242, 101, 34, 0.06);
    color: var(--ms-accent-warm, #f26522);
    overflow: hidden;
    transition:
      background var(--ms-dur-slow, 380ms) var(--ms-ease-standard, ease),
      border-bottom-color var(--ms-dur-base, 240ms) var(--ms-ease-standard, ease),
      color var(--ms-dur-base, 240ms) var(--ms-ease-standard, ease);
  }

  .dispatch-header::after {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(
      110deg,
      transparent 0%,
      rgba(255, 255, 255, 0.16) 36%,
      rgba(255, 255, 255, 0.46) 50%,
      rgba(255, 255, 255, 0.16) 64%,
      transparent 100%
    );
    transform: translateX(-145%);
    opacity: 0;
    pointer-events: none;
  }

  .dispatch-header--done {
    border-bottom-color: rgba(22, 146, 79, 0.18);
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.14), transparent 48%),
      rgba(22, 146, 79, 0.08);
    color: var(--ms-success, #16924f);
  }

  .dispatch-header--celebrate::after {
    animation: ms-status-sheen 0.9s var(--ms-ease-emphasized, ease);
  }

  .dispatch-header-main {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
    flex: 1;
  }

  .dispatch-icon-shell {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.34);
    border: 1px solid rgba(255, 255, 255, 0.24);
    flex-shrink: 0;
  }

  .dispatch-copy {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .dispatch-kicker {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: color-mix(in srgb, currentColor 72%, var(--ms-text-meta, #8c8896));
  }

  .dispatch-title {
    font-size: 13px;
    font-weight: 700;
    line-height: 1.25;
    letter-spacing: -0.01em;
    color: var(--ms-text-title, #16151b);
  }

  .dispatch-header--done .dispatch-title {
    color: color-mix(in srgb, var(--ms-success, #16924f) 82%, var(--ms-text-title, #16151b));
  }

  .dispatch-duration {
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 72px;
    padding: 7px 10px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.42);
    border: 1px solid rgba(255, 255, 255, 0.18);
    color: var(--ms-text-label, #5c5966);
    font-size: 11px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  .dispatch-list-shell {
    overflow: hidden;
    transform-origin: top center;
    will-change: height, opacity, transform;
  }

  .dispatch-list {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 14px 14px 10px;
  }

  .dispatch-card {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 14px 14px 13px;
    border-radius: 16px;
    border: 1px solid rgba(255, 255, 255, 0.18);
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.12), transparent 44%),
      var(--ms-surface-1, rgba(255, 255, 255, 0.92));
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.26),
      0 8px 18px rgba(30, 20, 14, 0.06);
    transition:
      background var(--ms-dur-slow, 380ms) var(--ms-ease-standard, ease),
      border-color var(--ms-dur-base, 240ms) var(--ms-ease-standard, ease),
      box-shadow var(--ms-dur-base, 240ms) var(--ms-ease-standard, ease);
  }

  .dispatch-card--done {
    border-color: rgba(22, 146, 79, 0.18);
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.10), transparent 44%),
      rgba(22, 146, 79, 0.08);
  }

  .dispatch-card--error {
    border-color: rgba(217, 54, 54, 0.18);
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.10), transparent 44%),
      rgba(217, 54, 54, 0.08);
  }

  .dispatch-card-icon {
    flex-shrink: 0;
    width: 16px;
    height: 16px;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-top: 3px;
    color: var(--ms-accent-warm, #f26522);
  }

  .dispatch-card--done .dispatch-card-icon {
    color: var(--ms-success, #16924f);
  }

  .dispatch-card--error .dispatch-card-icon {
    color: var(--ms-danger, #d93636);
  }

  .dispatch-spinner {
    display: block;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    border: 2px solid rgba(242, 101, 34, 0.18);
    border-top-color: currentColor;
    animation: ms-rotate 0.78s linear infinite;
  }

  .dispatch-tick {
    animation: ms-tick-pop 0.42s var(--ms-ease-emphasized, ease) 0.18s both;
  }

  .dispatch-cross {
    animation: ms-tick-pop 0.36s var(--ms-ease-emphasized, ease) 0.12s both;
  }

  @keyframes ms-tick-pop {
    0% {
      transform: scale(0.75);
      opacity: 0;
    }
    65% {
      transform: scale(1.08);
      opacity: 1;
    }
    100% {
      transform: scale(1);
      opacity: 1;
    }
  }

  .dispatch-card-body {
    display: flex;
    flex-direction: column;
    gap: 9px;
    min-width: 0;
    flex: 1;
  }

  .dispatch-card-row {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
  }

  .dispatch-card-copy {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }

  .dispatch-card-name {
    font-family: var(--ms-font-mono, ui-monospace, monospace);
    font-size: 12.5px;
    font-weight: 700;
    line-height: 1.25;
    color: var(--ms-text-title, #16151b);
  }

  .dispatch-card-desc {
    font-size: 12px;
    line-height: 1.4;
    color: var(--ms-text-label, #5c5966);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .dispatch-card-elapsed {
    font-size: 11px;
    font-weight: 700;
    color: var(--ms-text-meta, #8c8896);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .dispatch-bar-track {
    position: relative;
    height: 8px;
    overflow: hidden;
    border-radius: 999px;
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.42), transparent 55%),
      rgba(34, 30, 26, 0.08);
    box-shadow:
      inset 0 1px 2px rgba(33, 24, 18, 0.10),
      inset 0 1px 0 rgba(255, 255, 255, 0.24);
  }

  .dispatch-bar-fill {
    position: relative;
    height: 100%;
    border-radius: inherit;
    overflow: hidden;
    transition:
      width 1.1s linear,
      background var(--ms-dur-base, 240ms) var(--ms-ease-standard, ease),
      box-shadow var(--ms-dur-base, 240ms) var(--ms-ease-standard, ease);
  }

  .dispatch-bar-fill--running {
    background:
      linear-gradient(90deg, #f37a3d 0%, #f26522 34%, #ffb07b 62%, #f26522 100%);
    background-size: 220% 100%;
    box-shadow: 0 0 18px rgba(242, 101, 34, 0.18);
    animation: ms-progress-shimmer 2.4s linear infinite;
  }

  .dispatch-bar-fill--done {
    background: linear-gradient(90deg, #16924f 0%, #27b363 100%);
    box-shadow: 0 0 16px rgba(22, 146, 79, 0.18);
  }

  .dispatch-bar-fill--error {
    background: linear-gradient(90deg, #d93636 0%, #ee5b5b 100%);
    box-shadow: 0 0 14px rgba(217, 54, 54, 0.16);
  }

  .dispatch-bar-glow {
    position: absolute;
    inset: 0;
    background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.46), transparent);
    opacity: 0.68;
    mix-blend-mode: screen;
  }

  .dispatch-bar-fill--done .dispatch-bar-glow,
  .dispatch-bar-fill--error .dispatch-bar-glow {
    opacity: 0.4;
  }

  .dispatch-tools {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    padding: 2px 14px 14px;
  }

  .dispatch-tool-chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 30px;
    padding: 6px 10px 6px 8px;
    border-radius: 999px;
    border: 1px solid var(--ms-border-soft, rgba(90, 72, 58, 0.14));
    background: rgba(255, 255, 255, 0.62);
    color: var(--ms-text-label, #5c5966);
    font-size: 11px;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22);
  }

  .dispatch-tool-chip--running {
    border-color: rgba(242, 101, 34, 0.24);
    background: rgba(242, 101, 34, 0.08);
    color: var(--ms-accent-warm, #f26522);
  }

  .dispatch-tool-chip--done {
    border-color: rgba(22, 146, 79, 0.22);
    background: rgba(22, 146, 79, 0.09);
    color: var(--ms-success, #16924f);
  }

  .dispatch-tool-chip--error {
    border-color: rgba(217, 54, 54, 0.22);
    background: rgba(217, 54, 54, 0.08);
    color: var(--ms-danger, #d93636);
  }

  .dispatch-tool-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 14px;
    height: 14px;
    flex-shrink: 0;
  }

  .dispatch-tool-label {
    font-weight: 700;
    letter-spacing: 0.01em;
  }

  .dispatch-tool-count {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 24px;
    padding: 1px 5px;
    border-radius: 999px;
    background: rgba(0, 0, 0, 0.06);
    font-family: var(--ms-font-mono, ui-monospace, monospace);
    font-size: 10px;
    font-variant-numeric: tabular-nums;
    font-weight: 700;
  }

  .dispatch-tool-spin {
    display: inline-block;
    width: 9px;
    height: 9px;
    border: 1.5px solid currentColor;
    border-right-color: transparent;
    border-radius: 50%;
    animation: ms-rotate 0.75s linear infinite;
  }

  .dispatch-tool-check,
  .dispatch-tool-error {
    font-size: 10px;
    line-height: 1;
  }

  @media (max-width: 920px) {
    .dispatch-header {
      padding: 13px 14px;
    }

    .dispatch-duration {
      min-width: 64px;
      padding-inline: 9px;
    }

    .dispatch-list {
      padding: 12px 12px 9px;
    }

    .dispatch-card {
      padding: 12px 12px 11px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .dispatch-bar-fill--running,
    .dispatch-spinner,
    .dispatch-tool-spin,
    .dispatch-header--celebrate::after,
    .dispatch-tick,
    .dispatch-cross {
      animation: none;
    }
  }
</style>
