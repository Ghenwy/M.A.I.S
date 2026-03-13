<script lang="ts">
  // F-MR-07: Alert Thresholds — configurable thresholds saved to localStorage
  import { onMount } from 'svelte';

  interface Threshold {
    key: string;
    label: string;
    unit: string;
    min: number;
    max: number;
    step: number;
    value: number;
    warnAbove: boolean;
  }

  const STORAGE_KEY = 'mais-alert-thresholds';
  const DEFAULTS: Threshold[] = [
    { key: 'cpu',       label: 'CPU Usage',         unit: '%',     min: 0,   max: 100, step: 5,  value: 80,  warnAbove: true  },
    { key: 'ram',       label: 'RAM Usage',          unit: '%',     min: 0,   max: 100, step: 5,  value: 85,  warnAbove: true  },
    { key: 'ai_calls',  label: 'AI Calls / Session', unit: 'calls', min: 1,   max: 20,  step: 1,  value: 15,  warnAbove: true  },
    { key: 'agents',    label: 'Active Agents',      unit: '',      min: 1,   max: 34,  step: 1,  value: 10,  warnAbove: true  },
    { key: 'mem_fail',  label: 'Memory Read Fails',  unit: '',      min: 0,   max: 10,  step: 1,  value: 3,   warnAbove: true  },
  ];

  let thresholds = $state<Threshold[]>(DEFAULTS.map(t => ({ ...t })));
  let saved = $state(false);

  onMount(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const stored = JSON.parse(raw) as Record<string, number>;
        thresholds = thresholds.map(t => ({ ...t, value: stored[t.key] ?? t.value }));
      }
    } catch { /* use defaults */ }
  });

  function saveThresholds(): void {
    try {
      const record: Record<string, number> = {};
      for (const t of thresholds) record[t.key] = t.value;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
      saved = true;
      setTimeout(() => { saved = false; }, 2000);
    } catch { /* storage unavailable */ }
  }

  function resetDefaults(): void {
    thresholds = DEFAULTS.map(t => ({ ...t }));
  }

  function updateThreshold(key: string, raw: string): void {
    const val = parseFloat(raw);
    if (isNaN(val)) return;
    thresholds = thresholds.map(t => t.key === key ? { ...t, value: val } : t);
  }

  const pct = (t: Threshold): number => ((t.value - t.min) / (t.max - t.min)) * 100;
</script>

<section class="card alert-card" aria-labelledby="alert-title">
  <header class="card-header">
    <h3 id="alert-title" class="card-title">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
        <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
      </svg>
      Alert Thresholds
      <span class="badge badge-lime">F-MR-07</span>
    </h3>
  </header>

  <div class="card-body">
    <div class="threshold-list" role="list">
      {#each thresholds as t}
        <div class="threshold-item" role="listitem">
          <div class="threshold-header">
            <label class="threshold-label" for="thr-{t.key}">{t.label}</label>
            <div class="threshold-val-row">
              <span class="threshold-val" style="color:{t.value >= t.max * 0.8 ? 'var(--os-warning)' : 'var(--mais-green)'}">{t.value}</span>
              {#if t.unit}<span class="threshold-unit">{t.unit}</span>{/if}
            </div>
          </div>
          <input
            id="thr-{t.key}"
            class="range-input"
            type="range"
            min={t.min}
            max={t.max}
            step={t.step}
            value={t.value}
            oninput={(e) => updateThreshold(t.key, (e.currentTarget as HTMLInputElement).value)}
            aria-label="{t.label} threshold: {t.value}{t.unit}"
            style="--fill-pct:{pct(t)}%"
          />
          <div class="range-labels" aria-hidden="true">
            <span>{t.min}</span><span>{t.max}{t.unit}</span>
          </div>
        </div>
      {/each}
    </div>

    <div class="actions-row">
      <button class="btn-reset" onclick={resetDefaults} aria-label="Reset to defaults">Reset</button>
      <button class="btn-save" onclick={saveThresholds} aria-label="Save thresholds">
        {#if saved}Saved!{:else}Save{/if}
      </button>
    </div>
  </div>
</section>

<style>
  .card {
    background: var(--mais-bg-elevated-soft);
    border: 1px solid var(--db-card-border);
    border-radius: var(--mais-radius-md);
    overflow: hidden;
  }
  .card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--mais-space-3) var(--mais-space-4);
    border-bottom: 1px solid var(--db-border-sub);
  }
  .card-title {
    font-family: 'DM Sans', sans-serif;
    font-size: var(--mais-text-sm);
    font-weight: 600;
    color: var(--db-text);
    display: flex;
    align-items: center;
    gap: var(--mais-space-2);
    margin: 0;
  }
  .badge { font-size: 10px; font-weight: 600; padding: 1px 6px; border-radius: 100px; }
  .badge-lime { background: rgba(34, 197, 94, 0.15); color: var(--mais-green); }

  .card-body {
    padding: var(--mais-space-3) var(--mais-space-4);
    display: flex;
    flex-direction: column;
    gap: var(--mais-space-3);
  }

  .threshold-list { display: flex; flex-direction: column; gap: var(--mais-space-3); }
  .threshold-item { display: flex; flex-direction: column; gap: 3px; }

  .threshold-header { display: flex; justify-content: space-between; align-items: center; }
  .threshold-label { font-size: var(--mais-text-xs); color: var(--db-text-mute); }
  .threshold-val-row { display: flex; align-items: baseline; gap: 2px; }
  .threshold-val { font-size: var(--mais-text-sm); font-weight: 700; }
  .threshold-unit { font-size: 10px; color: var(--db-text-faint); }

  .range-input {
    -webkit-appearance: none;
    appearance: none;
    width: 100%;
    height: 4px;
    border-radius: 100px;
    background: linear-gradient(90deg, var(--mais-green) var(--fill-pct), rgba(255,255,255,.12) var(--fill-pct));
    /* outline suppressed: :focus-visible provides ring on thumb */
    outline: none;
    cursor: pointer;
  }

  .range-input:focus-visible {
    box-shadow: 0 0 0 3px var(--os-halo-focus);
    border-radius: 100px;
  }
  .range-input::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: var(--mais-green);
    cursor: pointer;
    box-shadow: 0 0 4px var(--os-success-subtle);
  }
  .range-input::-moz-range-thumb {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: var(--mais-green);
    border: none;
    cursor: pointer;
  }
  .range-input:focus-visible { box-shadow: var(--mais-shadow-focus); }

  .range-labels {
    display: flex;
    justify-content: space-between;
    font-size: 9px;
    color: var(--db-text-faint);
  }

  .actions-row { display: flex; gap: var(--mais-space-2); justify-content: flex-end; }
  .btn-reset {
    background: transparent;
    border: 1px solid rgba(255,255,255,.15);
    color: var(--db-text-mute);
    font-family: 'DM Sans', sans-serif;
    font-size: var(--mais-text-xs);
    font-weight: 500;
    padding: var(--mais-space-2) var(--mais-space-3);
    border-radius: var(--mais-radius-sm);
    cursor: pointer;
    transition: all 0.12s;
  }
  .btn-reset:hover { border-color: var(--db-text-faint); color: var(--db-text); }
  .btn-save {
    background: var(--os-success-subtle);
    border: 1px solid var(--os-wash-success);
    color: var(--mais-green);
    font-family: 'DM Sans', sans-serif;
    font-size: var(--mais-text-xs);
    font-weight: 600;
    padding: var(--mais-space-2) var(--mais-space-4);
    border-radius: var(--mais-radius-sm);
    cursor: pointer;
    transition: background 0.12s;
    min-width: 60px;
  }
  .btn-save:hover { background: var(--os-success-subtle); filter: brightness(1.1); }
  .btn-save:focus-visible, .btn-reset:focus-visible { outline: none; box-shadow: var(--mais-shadow-focus); }

  @media (prefers-reduced-motion: reduce) { .btn-reset, .btn-save { transition: none; } }
</style>
