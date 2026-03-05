<script lang="ts">
  // F-MR-01 (Metric Unification: 14 sources table) + F-MR-02 (Memory Explorer: 3-tier tree)
  import type { EventBus } from '../../../ipc/types';
  import { onMount } from 'svelte';

  interface Props { bus: EventBus; }
  const { bus }: Props = $props();

  const MAIS_ROOT = '/home/eco-user/projects/M.A.I.S';

  interface MemoryTier {
    key: string;
    label: string;
    path: string;
    color: string;
    badge: string;
    entries: unknown[];
    entryCount: number;
    status: 'loading' | 'loaded' | 'error';
    error?: string;
  }

  interface DataSource {
    id: string;
    path: string;
    status: 'available' | 'gap' | 'checking';
    type: string;
  }

  let activeView = $state<'sources' | 'memory'>('memory');
  let selectedTier = $state<string>('agent');
  let selectedEntry = $state<{ key: string; value: unknown } | null>(null);
  let searchQuery = $state('');

  let tiers = $state<MemoryTier[]>([
    { key: 'agent',     label: 'Agent Memory',     path: '.claude/Memory/agentMemory.json',     color: 'var(--mais-green)', badge: 'MB-*',    entries: [], entryCount: 0, status: 'loading' },
    { key: 'framework', label: 'Framework Memory',  path: '.claude/Memory/frameworkMemory.json', color: 'var(--mais-cyan)',  badge: 'K-*',     entries: [], entryCount: 0, status: 'loading' },
    { key: 'mais',      label: 'MAIS Memory',       path: '.claude/Memory/maisMemory.json',      color: 'var(--mais-sky)',   badge: 'P/N-*',   entries: [], entryCount: 0, status: 'loading' },
  ]);

  const DATA_SOURCES: DataSource[] = [
    { id: 'DS-01', path: '.claude/Memory/agentMemory.json',    status: 'checking', type: 'JSON' },
    { id: 'DS-02', path: '.claude/Memory/frameworkMemory.json', status: 'checking', type: 'JSON' },
    { id: 'DS-03', path: '.claude/Memory/maisMemory.json',      status: 'checking', type: 'JSON' },
    { id: 'DS-04', path: '.claude/Framework/commands/mais_executor/progress_executor.toon', status: 'checking', type: 'TOON' },
    { id: 'DS-05', path: '.claude/core/index/agents.json',      status: 'checking', type: 'JSON' },
    { id: 'DS-06', path: '.claude/core/index/skills.json',      status: 'checking', type: 'JSON' },
    { id: 'DS-07', path: '.claude/CHANGELOG.md',                status: 'checking', type: 'MD' },
    { id: 'DS-08', path: '.claude/Framework/reports/hardening/latest/release_gate_report.json', status: 'checking', type: 'JSON' },
    { id: 'DS-09', path: '.claude/Framework/reports/hardening/latest/framework_health_report.json', status: 'checking', type: 'JSON' },
    { id: 'DS-10', path: '.claude/Framework/logs/bot-audit.jsonl', status: 'gap',  type: 'JSONL' },
    { id: 'DS-11', path: '.claude/Framework/logs/session_metrics.jsonl', status: 'gap', type: 'JSONL' },
    { id: 'DS-12', path: 'http://localhost:5173/api/system/metrics', status: 'checking', type: 'API' },
    { id: 'DS-13', path: 'http://localhost:3333/events',       status: 'checking', type: 'SSE' },
    { id: 'DS-14', path: 'git log --oneline -5',               status: 'available', type: 'GIT' },
  ];

  let dataSources = $state(DATA_SOURCES);

  async function readMaisFile(relativePath: string): Promise<{ ok: boolean; data: string }> {
    const absPath = relativePath.startsWith('http') ? relativePath : `${MAIS_ROOT}/${relativePath}`;
    const res = await fetch(`/api/fs/read?path=${encodeURIComponent(absPath)}`);
    return res.json() as Promise<{ ok: boolean; data: string }>;
  }

  async function loadTier(key: string): Promise<void> {
    const tierIdx = tiers.findIndex(t => t.key === key);
    if (tierIdx < 0) return;
    try {
      const json = await readMaisFile(tiers[tierIdx].path);
      if (!json.ok || !json.data) throw new Error('unreadable');
      const parsed = JSON.parse(json.data) as Record<string, unknown>;
      // Flatten to entries array
      const entriesRaw = Object.values(parsed).find(v => v && typeof v === 'object' && !Array.isArray(v));
      const entries = entriesRaw
        ? Object.entries(entriesRaw as Record<string, unknown>).map(([k, v]) => ({ key: k, value: v }))
        : Object.entries(parsed).map(([k, v]) => ({ key: k, value: v }));
      tiers[tierIdx] = { ...tiers[tierIdx], entries, entryCount: entries.length, status: 'loaded' };
    } catch (e) {
      tiers[tierIdx] = { ...tiers[tierIdx], status: 'error', error: e instanceof Error ? e.message : 'read error' };
    }
  }

  async function checkDataSource(id: string): Promise<void> {
    const idx = dataSources.findIndex(s => s.id === id);
    if (idx < 0) return;
    if (dataSources[idx].status === 'gap') return; // pre-declared gaps
    try {
      const path = dataSources[idx].path;
      if (path.startsWith('http')) {
        const res = await fetch(path, { signal: AbortSignal.timeout(2000) });
        dataSources[idx] = { ...dataSources[idx], status: res.ok ? 'available' : 'gap' };
      } else {
        const absPath = `${MAIS_ROOT}/${path}`;
        const res = await fetch(`/api/fs/read?path=${encodeURIComponent(absPath)}`);
        const json = await res.json() as { ok: boolean };
        dataSources[idx] = { ...dataSources[idx], status: json.ok ? 'available' : 'gap' };
      }
    } catch {
      dataSources[idx] = { ...dataSources[idx], status: 'gap' };
    }
  }

  onMount(async () => {
    await Promise.all(tiers.map(t => loadTier(t.key)));
    // Check data sources in parallel (non-blocking)
    Promise.all(dataSources.filter(s => s.status === 'checking').map(s => checkDataSource(s.id)));
  });

  const activeTier = $derived(tiers.find(t => t.key === selectedTier));

  const filteredEntries = $derived(
    activeTier?.entries.filter((e: unknown) => {
      if (!searchQuery) return true;
      const entry = e as { key: string; value: unknown };
      return entry.key.toLowerCase().includes(searchQuery.toLowerCase()) ||
        JSON.stringify(entry.value).toLowerCase().includes(searchQuery.toLowerCase());
    }) ?? []
  );

  function selectEntry(e: unknown): void {
    const entry = e as { key: string; value: unknown };
    selectedEntry = selectedEntry?.key === entry.key ? null : { key: entry.key, value: entry.value };
  }

  const STATUS_COLOR: Record<string, string> = {
    available: 'var(--mais-green)',
    gap: '#FF6B6B',
    checking: 'var(--mais-sky)',
  };
</script>

<section class="card mem-card" aria-labelledby="mem-title">
  <header class="card-header">
    <h3 id="mem-title" class="card-title">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/>
        <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>
      </svg>
      Memory Explorer
      <span class="badge badge-cyan">F-MR-01</span>
      <span class="badge badge-green">F-MR-02</span>
    </h3>
    <div class="view-toggle" role="tablist" aria-label="View toggle">
      <button
        class="toggle-btn"
        class:active={activeView === 'memory'}
        role="tab"
        aria-selected={activeView === 'memory'}
        onclick={() => { activeView = 'memory'; }}
      >Memory</button>
      <button
        class="toggle-btn"
        class:active={activeView === 'sources'}
        role="tab"
        aria-selected={activeView === 'sources'}
        onclick={() => { activeView = 'sources'; }}
      >14 Sources</button>
    </div>
  </header>

  {#if activeView === 'memory'}
    <div class="mem-layout">
      <!-- Tier sidebar -->
      <nav class="tier-nav" aria-label="Memory tiers">
        {#each tiers as tier}
          <button
            class="tier-btn"
            class:active={selectedTier === tier.key}
            onclick={() => { selectedTier = tier.key; selectedEntry = null; }}
            aria-pressed={selectedTier === tier.key}
          >
            <span class="tier-dot" style="background:{tier.color}"></span>
            <div class="tier-info">
              <span class="tier-lbl">{tier.label}</span>
              <span class="tier-meta">
                {#if tier.status === 'loading'}
                  <span class="tier-spin" aria-hidden="true"></span>
                {:else if tier.status === 'error'}
                  <span style="color:#FF6B6B">{tier.error}</span>
                {:else}
                  <span style="color:{tier.color}">{tier.entryCount}</span> entries / <span class="tier-badge-code">{tier.badge}</span>
                {/if}
              </span>
            </div>
          </button>
        {/each}
      </nav>

      <!-- Entry list -->
      <div class="entry-list-wrap">
        <div class="search-row">
          <input
            class="search-input"
            type="search"
            placeholder="Search entries…"
            bind:value={searchQuery}
            aria-label="Search memory entries"
          />
          <span class="entry-count">{filteredEntries.length} / {activeTier?.entryCount ?? 0}</span>
        </div>
        {#if activeTier?.status === 'loading'}
          <p class="state-msg" aria-busy="true">Loading&hellip;</p>
        {:else if activeTier?.status === 'error'}
          <p class="state-msg state-err">{activeTier.error}</p>
        {:else if filteredEntries.length === 0}
          <p class="state-msg">No entries{searchQuery ? ' matching search' : ''}.</p>
        {:else}
          <ol class="entry-list" aria-label="{activeTier?.label} entries">
            {#each filteredEntries as e}
              {@const entry = e as { key: string; value: unknown }}
              <li>
                <button
                  class="entry-btn"
                  class:selected={selectedEntry?.key === entry.key}
                  onclick={() => selectEntry(e)}
                  aria-pressed={selectedEntry?.key === entry.key}
                >
                  <code class="entry-key" style="color:{activeTier?.color}">{entry.key}</code>
                  <span class="entry-preview">
                    {JSON.stringify(entry.value).slice(0, 60)}&hellip;
                  </span>
                </button>
              </li>
            {/each}
          </ol>
        {/if}
      </div>

      <!-- Detail panel -->
      <aside class="entry-detail" aria-label="Entry detail">
        {#if selectedEntry}
          <h4 class="detail-id" style="color:{activeTier?.color}">{selectedEntry.key}</h4>
          <pre class="detail-json" aria-label="Entry JSON">{JSON.stringify(selectedEntry.value, null, 2)}</pre>
        {:else}
          <span class="detail-empty">Select an entry to view</span>
        {/if}
      </aside>
    </div>

  {:else}
    <!-- F-MR-01: 14 Sources table -->
    <div class="sources-wrap">
      <p class="sources-subtitle">Metric Unification — all 14 data sources</p>
      <table class="sources-table" aria-label="Data sources status">
        <thead>
          <tr>
            <th scope="col">ID</th>
            <th scope="col">Path / Endpoint</th>
            <th scope="col">Type</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {#each dataSources as src}
            <tr>
              <td><code class="src-id">{src.id}</code></td>
              <td class="src-path" title={src.path}>{src.path}</td>
              <td><span class="src-type">{src.type}</span></td>
              <td>
                <span class="src-status" style="color:{STATUS_COLOR[src.status] ?? 'rgba(255,255,255,.4)'}">
                  {#if src.status === 'checking'}
                    <span class="mini-spin" aria-hidden="true"></span>
                  {/if}
                  {src.status === 'gap' ? 'RUNNABILITY_GAP' : src.status}
                </span>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
</section>

<style>
  .card {
    background: var(--mais-bg-elevated-soft);
    border: 1px solid rgba(30, 144, 255, 0.12);
    border-radius: var(--mais-radius-md);
    overflow: hidden;
    display: flex;
    flex-direction: column;
    min-height: 360px;
  }
  .card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--mais-space-3) var(--mais-space-4);
    border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    flex-shrink: 0;
    flex-wrap: wrap;
    gap: var(--mais-space-2);
  }
  .card-title {
    font-family: 'DM Sans', sans-serif;
    font-size: var(--mais-text-sm);
    font-weight: 600;
    color: var(--mais-white);
    display: flex;
    align-items: center;
    gap: var(--mais-space-2);
    margin: 0;
    flex-wrap: wrap;
  }
  .badge { font-size: 10px; font-weight: 600; padding: 1px 6px; border-radius: 100px; }
  .badge-green { background: rgba(50, 205, 50, 0.15); color: var(--mais-green); }
  .badge-cyan { background: rgba(0, 191, 255, 0.12); color: var(--mais-cyan); }

  .view-toggle { display: flex; gap: 2px; background: rgba(0,0,0,.20); border-radius: var(--mais-radius-sm); padding: 2px; }
  .toggle-btn {
    background: transparent;
    border: none;
    color: rgba(255,255,255,.45);
    font-family: 'DM Sans', sans-serif;
    font-size: var(--mais-text-xs);
    font-weight: 500;
    padding: 3px 10px;
    border-radius: 3px;
    cursor: pointer;
    transition: all 0.12s;
  }
  .toggle-btn.active { background: var(--mais-bg-elevated); color: var(--mais-white); font-weight: 600; }
  .toggle-btn:focus-visible { outline: none; box-shadow: var(--mais-shadow-focus); }

  /* Memory layout */
  .mem-layout {
    display: grid;
    grid-template-columns: 200px 1fr 220px;
    flex: 1;
    overflow: hidden;
  }

  .tier-nav {
    display: flex;
    flex-direction: column;
    border-right: 1px solid rgba(255,255,255,.06);
    overflow-y: auto;
  }
  .tier-btn {
    display: flex;
    align-items: flex-start;
    gap: var(--mais-space-2);
    padding: var(--mais-space-3) var(--mais-space-3);
    background: transparent;
    border: none;
    cursor: pointer;
    text-align: left;
    border-right: 2px solid transparent;
    transition: background 0.1s;
  }
  .tier-btn:hover { background: rgba(255,255,255,.04); }
  .tier-btn.active { background: rgba(50,205,50,.06); border-right-color: var(--mais-green); }
  .tier-btn:focus-visible { outline: none; box-shadow: inset 0 0 0 1px var(--mais-blue); }
  .tier-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; margin-top: 3px; }
  .tier-info { display: flex; flex-direction: column; gap: 2px; overflow: hidden; }
  .tier-lbl { font-size: var(--mais-text-xs); font-weight: 600; color: var(--mais-white); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .tier-meta { font-size: 10px; color: rgba(255,255,255,.40); }
  .tier-badge-code { font-family: 'Courier New', monospace; color: rgba(255,255,255,.30); }
  .tier-spin {
    display: inline-block;
    width: 10px; height: 10px;
    border: 1.5px solid rgba(50,205,50,.20);
    border-top-color: var(--mais-green);
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
    vertical-align: middle;
  }

  .entry-list-wrap {
    display: flex;
    flex-direction: column;
    border-right: 1px solid rgba(255,255,255,.06);
    overflow: hidden;
  }
  .search-row {
    display: flex;
    align-items: center;
    gap: var(--mais-space-2);
    padding: var(--mais-space-2) var(--mais-space-3);
    border-bottom: 1px solid rgba(255,255,255,.06);
    flex-shrink: 0;
  }
  .search-input {
    flex: 1;
    background: rgba(0,0,0,.20);
    border: 1px solid rgba(255,255,255,.10);
    border-radius: var(--mais-radius-sm);
    color: var(--mais-white);
    font-family: 'DM Sans', sans-serif;
    font-size: var(--mais-text-xs);
    padding: 4px 8px;
    outline: none;
  }
  .search-input:focus { border-color: rgba(30,144,255,.40); box-shadow: var(--mais-shadow-focus); }
  .entry-count { font-size: 10px; color: rgba(255,255,255,.30); white-space: nowrap; flex-shrink: 0; }

  .state-msg { font-size: var(--mais-text-xs); color: rgba(255,255,255,.40); padding: var(--mais-space-4); margin: 0; }
  .state-err { color: #FF6B6B; }

  .entry-list {
    list-style: none;
    margin: 0;
    padding: var(--mais-space-1) 0;
    overflow-y: auto;
    flex: 1;
  }
  .entry-list::-webkit-scrollbar { width: 4px; }
  .entry-list::-webkit-scrollbar-thumb { background: rgba(30,144,255,.15); border-radius: 2px; }
  .entry-btn {
    display: flex;
    flex-direction: column;
    gap: 2px;
    width: 100%;
    padding: var(--mais-space-2) var(--mais-space-3);
    background: transparent;
    border: none;
    cursor: pointer;
    text-align: left;
    transition: background 0.1s;
  }
  .entry-btn:hover { background: rgba(255,255,255,.04); }
  .entry-btn.selected { background: rgba(50,205,50,.08); }
  .entry-btn:focus-visible { outline: none; box-shadow: inset 0 0 0 1px var(--mais-green); }
  .entry-key { font-family: 'Courier New', monospace; font-size: 10px; font-weight: 600; }
  .entry-preview { font-size: 10px; color: rgba(255,255,255,.35); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 100%; }

  .entry-detail {
    padding: var(--mais-space-3);
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: var(--mais-space-2);
  }
  .entry-detail::-webkit-scrollbar { width: 4px; }
  .entry-detail::-webkit-scrollbar-thumb { background: rgba(30,144,255,.15); border-radius: 2px; }
  .detail-empty { font-size: var(--mais-text-xs); color: rgba(255,255,255,.25); align-self: center; margin: auto; }
  .detail-id { font-family: 'Courier New', monospace; font-size: var(--mais-text-xs); margin: 0; }
  .detail-json {
    font-family: 'Courier New', monospace;
    font-size: 10px;
    color: rgba(255,255,255,.65);
    white-space: pre-wrap;
    word-break: break-all;
    background: rgba(0,0,0,.20);
    border-radius: var(--mais-radius-sm);
    padding: var(--mais-space-2);
    overflow-y: auto;
    max-height: 300px;
    margin: 0;
  }

  /* Sources table */
  .sources-wrap { padding: var(--mais-space-3) var(--mais-space-4); overflow-y: auto; }
  .sources-subtitle { font-size: var(--mais-text-xs); color: rgba(255,255,255,.40); margin: 0 0 var(--mais-space-3); }
  .sources-table { width: 100%; border-collapse: collapse; font-size: var(--mais-text-xs); }
  .sources-table th {
    text-align: left;
    font-weight: 600;
    color: rgba(255,255,255,.45);
    padding: var(--mais-space-1) var(--mais-space-2);
    border-bottom: 1px solid rgba(255,255,255,.08);
    position: sticky;
    top: 0;
    background: var(--mais-bg-elevated-soft);
  }
  .sources-table td { padding: var(--mais-space-2); border-bottom: 1px solid rgba(255,255,255,.04); vertical-align: middle; }
  .src-id { font-family: 'Courier New', monospace; color: var(--mais-cyan); font-size: 10px; }
  .src-path { color: rgba(255,255,255,.55); max-width: 280px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .src-type { font-size: 9px; font-weight: 700; background: rgba(255,255,255,.06); padding: 1px 5px; border-radius: 3px; color: rgba(255,255,255,.55); }
  .src-status { font-weight: 600; font-size: 10px; display: flex; align-items: center; gap: 4px; }
  .mini-spin {
    display: inline-block;
    width: 9px; height: 9px;
    border: 1.5px solid rgba(135,206,235,.20);
    border-top-color: var(--mais-sky);
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
  }

  @keyframes spin { to { transform: rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) {
    .tier-spin, .mini-spin { animation: none; }
    .tier-btn, .toggle-btn, .entry-btn { transition: none; }
  }
</style>
