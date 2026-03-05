<script lang="ts">
  // G-09: Cost tracking for F-GC-01 IntelligenceEngine
  // Max 20 calls/session, ~$0.001/call estimate

  import { onMount } from 'svelte';

  const MAX_CALLS = 20;
  const COST_PER_CALL = 0.001; // USD estimate
  const STORAGE_KEY = 'mais-intelligence-calls';

  let callCount = $state(0);
  let lastReset = $state<string>('');

  const usedPct = $derived(Math.min((callCount / MAX_CALLS) * 100, 100));
  const estimatedCost = $derived((callCount * COST_PER_CALL).toFixed(3));
  const remaining = $derived(MAX_CALLS - callCount);

  const barColor = $derived(
    usedPct < 50 ? 'var(--mais-green)' :
    usedPct < 80 ? 'var(--mais-lime)' : '#FF6B6B',
  );

  function loadState(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const s = JSON.parse(raw) as { count: number; date: string };
        // Reset if different day
        const today = new Date().toISOString().slice(0, 10);
        if (s.date === today) {
          callCount = s.count;
          lastReset = s.date;
        } else {
          resetCounter();
        }
      }
    } catch { /* storage unavailable */ }
  }

  function resetCounter(): void {
    callCount = 0;
    const today = new Date().toISOString().slice(0, 10);
    lastReset = today;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ count: 0, date: today }));
    } catch { /* storage unavailable */ }
  }

  onMount(() => { loadState(); });
</script>

<section class="card cost-card" aria-labelledby="cost-title">
  <header class="card-header">
    <h3 id="cost-title" class="card-title">AI Cost Tracker</h3>
    <span class="badge badge-cyan">G-09</span>
  </header>

  <div class="card-body">
    <div class="cost-row">
      <span class="cost-label">Intelligence calls</span>
      <span class="cost-value">
        <strong style="color:{barColor}">{callCount}</strong>
        <span class="cost-max">/ {MAX_CALLS}</span>
      </span>
    </div>

    <div class="bar-track" role="progressbar" aria-valuenow={callCount} aria-valuemin={0} aria-valuemax={MAX_CALLS} aria-label="API calls used">
      <div class="bar-fill" style="width:{usedPct}%; background:{barColor}"></div>
    </div>

    <div class="cost-row cost-meta">
      <span class="cost-label">Est. cost (session)</span>
      <span class="cost-value" style="color:var(--mais-lime)">${estimatedCost}</span>
    </div>
    <div class="cost-row">
      <span class="cost-label">Remaining</span>
      <span class="cost-value" style="color:{remaining > 5 ? 'var(--mais-green)' : '#FF6B6B'}">{remaining}</span>
    </div>
    {#if lastReset}
      <div class="cost-row">
        <span class="cost-label cost-dim">Reset date</span>
        <span class="cost-value cost-dim">{lastReset}</span>
      </div>
    {/if}

    {#if callCount >= MAX_CALLS}
      <div class="cost-alert" role="alert">
        Limit reached — Intelligence Engine locked until next session.
      </div>
    {/if}
  </div>
</section>

<style>
  .card {
    background: var(--mais-bg-elevated-soft);
    border: 1px solid rgba(30, 144, 255, 0.12);
    border-radius: var(--mais-radius-md);
    overflow: hidden;
  }
  .card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--mais-space-3) var(--mais-space-4);
    border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  }
  .card-title {
    font-family: 'DM Sans', sans-serif;
    font-size: var(--mais-text-sm);
    font-weight: 600;
    color: var(--mais-white);
    margin: 0;
  }
  .badge { font-size: 10px; font-weight: 600; padding: 1px 6px; border-radius: 100px; }
  .badge-cyan { background: rgba(0, 191, 255, 0.15); color: var(--mais-cyan); }

  .card-body {
    padding: var(--mais-space-3) var(--mais-space-4);
    display: flex;
    flex-direction: column;
    gap: var(--mais-space-2);
  }

  .cost-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: var(--mais-text-xs);
  }
  .cost-label { color: rgba(255, 255, 255, 0.50); }
  .cost-value { font-weight: 600; color: var(--mais-white); }
  .cost-max { font-weight: 400; color: rgba(255, 255, 255, 0.35); margin-left: 2px; }
  .cost-meta { margin-top: var(--mais-space-1); }
  .cost-dim { color: rgba(255, 255, 255, 0.25) !important; }

  .bar-track {
    height: 5px;
    background: rgba(255, 255, 255, 0.08);
    border-radius: 100px;
    overflow: hidden;
  }
  .bar-fill {
    height: 100%;
    border-radius: 100px;
    transition: width 0.3s ease;
  }

  .cost-alert {
    font-size: var(--mais-text-xs);
    color: #FF6B6B;
    background: rgba(255, 107, 107, 0.10);
    border: 1px solid rgba(255, 107, 107, 0.25);
    border-radius: var(--mais-radius-sm);
    padding: var(--mais-space-2) var(--mais-space-3);
    margin-top: var(--mais-space-1);
  }

  @media (prefers-reduced-motion: reduce) { .bar-fill { transition: none; } }
</style>
