<script lang="ts">
  interface Props {
    before: number | null;
    after: number | null;
    agent: string;
  }

  let { before = null, after = null, agent = '' }: Props = $props();

  let delta = $derived(
    before !== null && after !== null ? after - before : null
  );

  function fmt(n: number | null): string {
    return n !== null ? String(n) : '--';
  }

  function deltaLabel(n: number | null): string {
    if (n === null) return '--';
    if (n > 0) return `+${n}`;
    return String(n);
  }

  function deltaClass(n: number | null): string {
    if (n === null) return 'delta-null';
    if (n > 0) return 'delta-pos';
    if (n < 0) return 'delta-neg';
    return 'delta-zero';
  }
</script>

<div class="panel score-delta" data-testid="score-delta">
  {#if agent}
    <div class="panel-header">
      {agent.replace('mais_', '')}
    </div>
  {:else}
    <div class="panel-header">SELECT AN AGENT</div>
  {/if}

  <div class="delta-row">
    <div class="delta-block">
      <span class="delta-label">BEFORE</span>
      <span class="delta-num before">{fmt(before)}</span>
    </div>
    <div class="delta-block">
      <span class="delta-label">AFTER</span>
      <span class="delta-num after">{fmt(after)}</span>
    </div>
    <div class="delta-block">
      <span class="delta-label">DELTA</span>
      <span class="delta-num {deltaClass(delta)}">{deltaLabel(delta)}</span>
    </div>
  </div>
</div>

<style>
  .score-delta {
    padding: var(--space-sm);
  }

  .delta-row {
    display: flex;
    gap: var(--space-lg, 24px);
    align-items: flex-end;
    padding: var(--space-sm) 0;
  }

  .delta-block {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    min-width: 60px;
  }

  .delta-label {
    font-size: 9px;
    letter-spacing: 1px;
    color: var(--crt-text-dim);
  }

  .delta-num {
    font-size: 28px;
    font-weight: bold;
    font-family: var(--font-mono);
    line-height: 1;
  }

  .before  { color: var(--crt-text); }
  .after   { color: var(--crt-info, var(--crt-text)); }

  .delta-null { color: var(--crt-text-dim); }
  .delta-pos  { color: var(--crt-success); font-weight: bold; }
  .delta-neg  { color: var(--crt-error); }
  .delta-zero { color: var(--crt-text-dim); }
</style>
