<script lang="ts">
  import { contextWarningLevel, formatContextLabel } from '../domain/state/useContextMetrics';

  interface Props {
    tokens: number;
    limit: number;
    gitBranch?: string;
  }

  let { tokens, limit, gitBranch = '' }: Props = $props();

  let ratio = $derived(limit > 0 ? Math.min(tokens / limit, 1) : 0);
  let level = $derived(contextWarningLevel(ratio));
  let label = $derived(formatContextLabel(tokens, limit));
  let widthPct = $derived(`${(ratio * 100).toFixed(1)}%`);
</script>

<div
  class="ctx-bar"
  role="meter"
  aria-valuenow={tokens}
  aria-valuemin={0}
  aria-valuemax={limit}
  aria-label="Context window usage"
>
  <div class="ctx-track">
    <div
      class="ctx-fill"
      class:ctx-warning={level === 'warning'}
      class:ctx-critical={level === 'critical'}
      style="width: {widthPct}"
    ></div>
  </div>
  <span class="ctx-label">{label}</span>
  {#if gitBranch}
    <span class="ctx-git" title="Git branch">{gitBranch}</span>
  {/if}
</div>

<style>
  .ctx-bar {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 11px;
    color: var(--ms-text-secondary, #888);
  }

  .ctx-track {
    flex: 1;
    height: 4px;
    background: var(--ms-border, #333);
    border-radius: 2px;
    overflow: hidden;
    min-width: 60px;
    max-width: 120px;
  }

  .ctx-fill {
    height: 100%;
    background: var(--ms-accent, #4a9eff);
    border-radius: 2px;
    transition: width 0.3s ease;
  }

  .ctx-fill.ctx-warning {
    background: var(--ms-warning, #f5a623);
  }

  .ctx-fill.ctx-critical {
    background: var(--ms-error, #e74c3c);
  }

  .ctx-label {
    white-space: nowrap;
  }

  .ctx-git {
    white-space: nowrap;
    opacity: 0.7;
    font-family: var(--ms-font-mono, 'SF Mono', Monaco, 'Cascadia Code', monospace);
  }

  .ctx-git::before {
    content: '⌥ ';
  }
</style>
