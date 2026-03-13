<script lang="ts">
  import type { EventBus } from '../../../ipc/types';
  import { onMount, onDestroy } from 'svelte';
  import { fade } from 'svelte/transition';
  import { buildStudioPanelModel, type AgentStudioSummaryPayload } from '../studio-panel-model';

  interface Props { bus: EventBus; }
  const { bus: _bus }: Props = $props();

  type SubTab = 'overview' | 'iterations' | 'signals';

  const DEFAULT_POLL_INTERVAL_MS = 90_000;
  const SUB_TABS: Array<{ id: SubTab; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'iterations', label: 'Iterations' },
    { id: 'signals', label: 'Signals' },
  ];

  let activeSubTab = $state<SubTab>('overview');
  let payload = $state<AgentStudioSummaryPayload | null>(null);
  let loading = $state(true);
  let error = $state<string | null>(null);
  let isInitialLoad = $state(true);
  let pollTimer: ReturnType<typeof setInterval> | null = null;

  const model = $derived(payload ? buildStudioPanelModel(payload) : null);

  function clearPollTimer(): void {
    if (pollTimer !== null) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  function schedulePoll(intervalMs: number | null | undefined): void {
    clearPollTimer();
    const pollMs = typeof intervalMs === 'number' && intervalMs > 0 ? intervalMs : DEFAULT_POLL_INTERVAL_MS;
    pollTimer = setInterval(() => { void loadData(); }, pollMs);
  }

  onMount(async () => {
    await loadData();
  });

  onDestroy(() => {
    clearPollTimer();
  });

  async function loadData(): Promise<void> {
    if (isInitialLoad) loading = true;
    error = null;

    try {
      const res = await fetch('/api/agent-studio/summary');
      if (!res.ok) {
        throw new Error(`Agent Studio request failed (${res.status})`);
      }

      const json = await res.json() as { ok: boolean; data?: AgentStudioSummaryPayload; error?: string };
      if (!json.ok || !json.data) {
        throw new Error(json.error ?? 'Agent Studio data unavailable');
      }

      payload = json.data;
      schedulePoll(json.data.refreshIntervalMs);
    } catch (e) {
      error = e instanceof Error ? e.message : 'Failed to load Agent Studio data';
      schedulePoll(DEFAULT_POLL_INTERVAL_MS);
    } finally {
      loading = false;
      isInitialLoad = false;
    }
  }
</script>

<section class="card agent-studio-panel" aria-labelledby="studio-title">
  <header class="card-header">
    <div class="title-wrap">
      <h3 id="studio-title" class="card-title">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M12 3l7 4v10l-7 4-7-4V7l7-4z"/>
          <path d="M12 12l7-5"/>
          <path d="M12 12v9"/>
          <path d="M12 12L5 7"/>
        </svg>
        Agent Studio
      </h3>
      {#if model}
        <span class="meta-text">Generated {model.generatedAt}</span>
      {/if}
    </div>
    <button class="refresh-btn" onclick={loadData} aria-label="Refresh Agent Studio data">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M21 2v6h-6M3 22v-6h6M20.49 9A9 9 0 0 0 5.64 5.64L3 9m18 6l-2.64 3.36A9 9 0 0 1 3.51 15"/>
      </svg>
    </button>
  </header>

  <nav class="studio-sub-tabs" aria-label="Agent Studio sections">
    {#each SUB_TABS as tab}
      <button
        class="sub-tab"
        class:active={activeSubTab === tab.id}
        role="tab"
        aria-selected={activeSubTab === tab.id}
        onclick={() => { activeSubTab = tab.id; }}
      >
        {tab.label}
      </button>
    {/each}
  </nav>

  <div class="card-body">
    {#if loading}
      <div class="sk-wrap" role="status" aria-label="Loading Agent Studio...">
        <div class="studio-overview-grid">
          {#each [1, 2] as _}
            <div class="sk-card">
              <div class="sk-block" style="height:12px;width:120px"></div>
              <div class="sk-block" style="height:18px;width:64px;margin-top:8px"></div>
              <div class="sk-grid">
                {#each [1,2,3,4,5,6] as _}
                  <div class="sk-block" style="height:14px"></div>
                {/each}
              </div>
            </div>
          {/each}
        </div>
      </div>
    {:else if error}
      <div class="state-box state-error" role="alert">
        <span>{error}</span>
        <button class="inline-btn" onclick={loadData}>Retry</button>
      </div>
    {:else if model}
      <div transition:fade={{ duration: 150 }}>
        {#if payload && payload.warnings.length > 0}
          <div class="warning-banner" role="status">
            {#each payload.warnings as warning}
              <span class="warning-chip">{warning}</span>
            {/each}
          </div>
        {/if}

        {#if activeSubTab === 'overview'}
          <div class="studio-overview-grid">
            {#each model.overviewCards as card}
              <article class="workspace-card" data-workspace={card.id}>
                <div class="workspace-card-header">
                  <div>
                    <h4>{card.label}</h4>
                    <p class="status-text">{card.statusLabel}</p>
                  </div>
                  <span class="status-badge">{card.statusLabel}</span>
                </div>
                <div class="metric-grid">
                  {#each card.metrics as metric}
                    <div class="metric-row">
                      <span class="metric-label">{metric.label}</span>
                      <span class="metric-value">{metric.value}</span>
                    </div>
                  {/each}
                </div>
                {#if card.warnings.length > 0}
                  <ul class="warning-list">
                    {#each card.warnings as warning}
                      <li>{warning}</li>
                    {/each}
                  </ul>
                {/if}
              </article>
            {/each}
          </div>

          <div class="studio-delta-strip">
            {#each model.deltaChips as chip}
              <div class="delta-chip">
                <span class="delta-label">{chip.label}</span>
                <span class="delta-value">{chip.value}</span>
              </div>
            {/each}
          </div>
        {:else if activeSubTab === 'iterations'}
          <div class="iteration-grid">
            {#each model.iterationPanels as panel}
              <article class="iteration-panel">
                <div class="section-header">
                  <div>
                    <h4>{panel.label}</h4>
                    <p class="status-text">{panel.statusLabel}</p>
                  </div>
                </div>

                {#if panel.rows.length > 0}
                  <div class="table-wrap">
                    <table class="iteration-table">
                      <thead>
                        <tr>
                          <th>Iter</th>
                          <th>Version</th>
                          <th>Pass</th>
                          <th>Timestamp</th>
                          <th>Origin</th>
                          <th>Conf</th>
                        </tr>
                      </thead>
                      <tbody>
                        {#each panel.rows as row}
                          <tr>
                            <td>{row.iteration}</td>
                            <td>{row.version}</td>
                            <td>{row.passRate}</td>
                            <td>{row.timestamp}</td>
                            <td>{row.origin}</td>
                            <td>{row.confidence}</td>
                          </tr>
                        {/each}
                      </tbody>
                    </table>
                  </div>
                {:else}
                  <p class="empty-copy">No iteration data available.</p>
                {/if}

                {#if panel.warnings.length > 0}
                  <ul class="warning-list">
                    {#each panel.warnings as warning}
                      <li>{warning}</li>
                    {/each}
                  </ul>
                {/if}
              </article>
            {/each}
          </div>
        {:else if activeSubTab === 'signals'}
          <div class="signal-grid">
            {#each model.signalPanels as panel}
              <article class="signal-card">
                <div class="section-header">
                  <div>
                    <h4>{panel.label}</h4>
                    <p class="status-text">{panel.statusLabel}</p>
                  </div>
                </div>
                <div class="signal-list">
                  {#each panel.items as item}
                    <div class="signal-row">
                      <span class="metric-label">{item.label}</span>
                      <span class="metric-value">{item.value}</span>
                    </div>
                  {/each}
                </div>
                {#if panel.warnings.length > 0}
                  <ul class="warning-list">
                    {#each panel.warnings as warning}
                      <li>{warning}</li>
                    {/each}
                  </ul>
                {/if}
              </article>
            {/each}
          </div>
        {/if}
      </div>
    {/if}
  </div>
</section>

<style>
  .card {
    background: var(--mais-bg-elevated-soft);
    border: 1px solid var(--db-card-border);
    border-radius: var(--mais-radius-md);
    overflow: hidden;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }

  .card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--mais-space-3);
    padding: var(--mais-space-3) var(--mais-space-4);
    border-bottom: 1px solid var(--db-border-sub);
  }

  .title-wrap {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
  }

  .card-title {
    margin: 0;
    display: flex;
    align-items: center;
    gap: var(--mais-space-2);
    font-size: var(--mais-text-sm);
    font-weight: 600;
    color: var(--db-text);
  }

  .meta-text {
    font-size: 0.75rem;
    color: var(--db-text-mute);
  }

  .refresh-btn,
  .inline-btn {
    background: none;
    border: 1px solid var(--db-border);
    color: var(--db-text-dim);
    border-radius: var(--mais-radius-sm);
    padding: 0.35rem 0.5rem;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    transition: background 0.12s, color 0.12s;
  }

  .refresh-btn:hover,
  .inline-btn:hover {
    background: var(--db-hover);
    color: var(--mais-green);
  }

  .studio-sub-tabs {
    display: flex;
    gap: var(--mais-space-2);
    padding: var(--mais-space-3) var(--mais-space-4) 0;
    flex-wrap: wrap;
  }

  .sub-tab {
    background: transparent;
    border: 1px solid var(--db-border);
    color: var(--db-text-mute);
    border-radius: 999px;
    padding: 0.35rem 0.75rem;
    cursor: pointer;
    font-size: 0.75rem;
    font-weight: 600;
  }

  .sub-tab.active {
    color: var(--mais-green);
    border-color: rgba(34, 197, 94, 0.35);
    background: rgba(34, 197, 94, 0.10);
  }

  .card-body {
    padding: var(--mais-space-4);
    display: flex;
    flex-direction: column;
    gap: var(--mais-space-4);
  }

  .warning-banner {
    display: flex;
    flex-wrap: wrap;
    gap: var(--mais-space-2);
    margin-bottom: var(--mais-space-4);
  }

  .warning-chip {
    font-size: 0.75rem;
    color: #fbbf24;
    background: rgba(251, 191, 36, 0.12);
    border: 1px solid rgba(251, 191, 36, 0.25);
    border-radius: 999px;
    padding: 0.25rem 0.6rem;
  }

  .studio-overview-grid,
  .iteration-grid,
  .signal-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--mais-space-4);
  }

  .workspace-card,
  .iteration-panel,
  .signal-card,
  .sk-card {
    background: var(--mais-bg-elevated);
    border: 1px solid var(--db-border);
    border-radius: var(--mais-radius-md);
    padding: var(--mais-space-4);
  }

  .workspace-card-header,
  .section-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--mais-space-3);
    margin-bottom: var(--mais-space-3);
  }

  .workspace-card h4,
  .iteration-panel h4,
  .signal-card h4 {
    margin: 0;
    font-size: var(--mais-text-base);
    color: var(--db-text);
  }

  .status-text {
    margin: 0.2rem 0 0;
    font-size: 0.75rem;
    color: var(--db-text-mute);
  }

  .status-badge {
    font-size: 0.7rem;
    font-weight: 700;
    padding: 0.2rem 0.6rem;
    border-radius: 999px;
    color: var(--mais-green);
    background: rgba(34, 197, 94, 0.10);
    border: 1px solid rgba(34, 197, 94, 0.2);
    white-space: nowrap;
  }

  .metric-grid,
  .signal-list {
    display: grid;
    gap: 0.65rem;
  }

  .metric-row,
  .signal-row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--mais-space-3);
    border-bottom: 1px solid var(--db-border-sub);
    padding-bottom: 0.45rem;
  }

  .metric-label {
    font-size: 0.78rem;
    color: var(--db-text-mute);
  }

  .metric-value {
    font-size: 0.82rem;
    color: var(--db-text);
    text-align: right;
    word-break: break-word;
  }

  .studio-delta-strip {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--mais-space-3);
  }

  .delta-chip {
    background: var(--mais-bg-elevated);
    border: 1px solid var(--db-border);
    border-radius: var(--mais-radius-md);
    padding: 0.85rem 1rem;
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
  }

  .delta-label {
    font-size: 0.72rem;
    color: var(--db-text-mute);
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }

  .delta-value {
    font-size: 1rem;
    font-weight: 700;
    color: var(--db-text);
  }

  .table-wrap {
    overflow-x: auto;
  }

  .iteration-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.78rem;
  }

  .iteration-table th,
  .iteration-table td {
    text-align: left;
    padding: 0.55rem 0.45rem;
    border-bottom: 1px solid var(--db-border-sub);
    color: var(--db-text);
    white-space: nowrap;
  }

  .iteration-table th {
    font-size: 0.7rem;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--db-text-mute);
  }

  .warning-list {
    margin: var(--mais-space-3) 0 0;
    padding-left: 1rem;
    color: #fbbf24;
    font-size: 0.75rem;
  }

  .warning-list li + li {
    margin-top: 0.35rem;
  }

  .state-box {
    border-radius: var(--mais-radius-md);
    padding: 1rem;
    border: 1px solid var(--db-border);
    background: var(--mais-bg-elevated);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--mais-space-3);
  }

  .state-error {
    color: #fca5a5;
  }

  .empty-copy {
    margin: 0;
    color: var(--db-text-mute);
    font-size: 0.8rem;
  }

  .sk-wrap {
    display: flex;
    flex-direction: column;
    gap: var(--mais-space-4);
  }

  .sk-grid {
    display: grid;
    gap: 0.6rem;
    margin-top: var(--mais-space-3);
  }

  .sk-block {
    background: linear-gradient(90deg, var(--db-border-sub) 25%, rgba(255,255,255,0.06) 50%, var(--db-border-sub) 75%);
    background-size: 300px 100%;
    animation: sk-shimmer 1.5s ease-in-out infinite;
    border-radius: 4px;
  }

  @keyframes sk-shimmer {
    0% { background-position: -300px 0; }
    100% { background-position: calc(300px + 100%) 0; }
  }

  @media (max-width: 920px) {
    .studio-overview-grid,
    .iteration-grid,
    .signal-grid,
    .studio-delta-strip {
      grid-template-columns: 1fr;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .refresh-btn,
    .inline-btn {
      transition: none;
    }

    .sk-block {
      animation: none;
    }
  }
</style>
