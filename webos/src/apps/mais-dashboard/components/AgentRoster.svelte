<script lang="ts">
  // F-MR-03: Agent Roster — 34-agent grid organized by tier (Challenger/Masters/Diamonds/Emeralds)
  // Replaces AgentHeatmap; same card shell. Uses /api/plan/workload to mark used agents.
  import type { EventBus } from '../../../ipc/types';
  import { onMount, onDestroy } from 'svelte';
  import { fade } from 'svelte/transition';

  interface Props { bus: EventBus; }
  const { bus: _bus }: Props = $props();

  // ── Types ──────────────────────────────────────────────────────────────────
  type Tier = 'challenger' | 'master' | 'diamond' | 'emerald';

  interface AgentInfo {
    name: string;
    tier: Tier;
    domain: string;
    label: string;
  }

  // ── Short-label generator ─────────────────────────────────────────────────
  function mkLabel(name: string, tier: Tier): string {
    if (name === 'mais_researcher') return 'rsrch';
    const s = name
      .replace('mais_', '')
      .replace('tech_excell', 'tech')
      .replace('ops_docs', 'ops')
      .replace('security', 'sec')
      .replace('styles', 'sty')
      .replace('_master', '')
      .replace('_worker_three', '.w3')
      .replace('_worker_two',   '.w2')
      .replace('_worker_one',   '.w1')
      .replace('_three', '.3')
      .replace('_two',   '.2')
      .replace('_one',   '.1');
    return tier === 'master' ? s + '.M' : s;
  }

  // ── Static registry (agents.json v3.0.0) ─────────────────────────────────
  const RAW: Array<[string, Tier, string]> = [
    ['mais_cto',                  'challenger', 'cross-domain'],
    ['mais_back_master',          'master',  'back'],
    ['mais_front_master',         'master',  'front'],
    ['mais_ops_docs_master',      'master',  'ops_docs'],
    ['mais_qa_master',            'master',  'qa'],
    ['mais_security_master',      'master',  'security'],
    ['mais_styles_master',        'master',  'styles'],
    ['mais_tech_excell',          'master',  'tech_excell'],
    ['mais_back_one',             'diamond', 'back'],
    ['mais_back_two',             'diamond', 'back'],
    ['mais_front_one',            'diamond', 'front'],
    ['mais_front_two',            'diamond', 'front'],
    ['mais_ops_docs_one',         'diamond', 'ops_docs'],
    ['mais_qa_one',               'diamond', 'qa'],
    ['mais_qa_two',               'diamond', 'qa'],
    ['mais_researcher',           'diamond', 'research'],
    ['mais_sec_one',              'diamond', 'security'],
    ['mais_sec_two',              'diamond', 'security'],
    ['mais_styles_one',           'diamond', 'styles'],
    ['mais_tech_one',             'diamond', 'tech_excell'],
    ['mais_back_worker_one',      'emerald', 'back'],
    ['mais_back_worker_two',      'emerald', 'back'],
    ['mais_back_worker_three',    'emerald', 'back'],
    ['mais_front_worker_one',     'emerald', 'front'],
    ['mais_front_worker_two',     'emerald', 'front'],
    ['mais_front_worker_three',   'emerald', 'front'],
    ['mais_ops_docs_worker_one',  'emerald', 'ops_docs'],
    ['mais_qa_worker_one',        'emerald', 'qa'],
    ['mais_qa_worker_two',        'emerald', 'qa'],
    ['mais_qa_worker_three',      'emerald', 'qa'],
    ['mais_sec_worker_one',       'emerald', 'security'],
    ['mais_sec_worker_two',       'emerald', 'security'],
    ['mais_styles_worker_one',    'emerald', 'styles'],
    ['mais_tech_worker_one',      'emerald', 'tech_excell'],
  ];

  const AGENTS: AgentInfo[] = RAW.map(([name, tier, domain]) => ({
    name, tier, domain, label: mkLabel(name, tier),
  }));

  // ── Domain color palette ─────────────────────────────────────────────────
  const DOMAIN_COLOR: Record<string, string> = {
    'back':         'var(--mais-blue)',
    'front':        'var(--mais-purple)',
    'qa':           'var(--mais-green)',
    'security':     'var(--os-error)',
    'styles':       'var(--mais-pink)',
    'tech_excell':  'var(--os-warning)',
    'ops_docs':     'var(--mais-cyan)',
    'research':     'var(--mais-orange)',
    'cross-domain': 'var(--mais-indigo)',
  };

  // ── Tier config ───────────────────────────────────────────────────────────
  const TIER_CFG: Record<Tier, { label: string; color: string }> = {
    challenger: { label: 'Challenger', color: 'var(--os-warning)' },
    master:     { label: 'Masters',    color: 'var(--mais-purple)' },
    diamond:    { label: 'Diamonds',   color: 'var(--mais-blue)' },
    emerald:    { label: 'Emeralds',   color: 'var(--mais-green)' },
  };

  const TIERS: Tier[] = ['challenger', 'master', 'diamond', 'emerald'];

  function tierAgents(tier: Tier): AgentInfo[] {
    return AGENTS.filter(a => a.tier === tier);
  }

  // ── Workload data (which agents appear in plans) ──────────────────────────
  let usedSet = $state<Set<string>>(new Set());
  let loading = $state(true);
  let pollTimer: ReturnType<typeof setInterval> | null = null;

  async function loadWorkload(): Promise<void> {
    try {
      const res = await fetch('/api/plan/workload');
      const json = await res.json() as { ok: boolean; data?: Record<string, unknown> };
      if (json.ok && json.data) {
        usedSet = new Set(Object.keys(json.data));
      }
    } catch { /* keep empty */ }
    loading = false;
  }

  onMount(async () => {
    await loadWorkload();
    pollTimer = setInterval(() => { void loadWorkload(); }, 90_000);
  });

  onDestroy(() => { if (pollTimer !== null) clearInterval(pollTimer); });

  const activeCount = $derived(() => usedSet.size);

  // ── Hover state ───────────────────────────────────────────────────────────
  let hoverName = $state<string | null>(null);

  function getHoverAgent(): AgentInfo | null {
    if (!hoverName) return null;
    return AGENTS.find(a => a.name === hoverName) ?? null;
  }

  const hoverAgent = $derived.by(() => getHoverAgent());
</script>

<section class="card roster-card" aria-labelledby="roster-title">
  <header class="card-header">
    <h3 id="roster-title" class="card-title">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <circle cx="9" cy="7" r="4"/><path d="M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/>
        <path d="M16 3.13a4 4 0 0 1 0 7.75"/><path d="M21 21v-2a4 4 0 0 0-3-3.87"/>
      </svg>
      Agent Roster
      <span class="badge badge-blue">F-MR-03</span>
    </h3>
    <div class="roster-stats" aria-label="Roster statistics">
      <span class="stat-pill"><strong style="color:var(--mais-blue)">{AGENTS.length}</strong> agents</span>
      {#if !loading}
        <span class="stat-pill"><strong style="color:var(--mais-green)">{activeCount()}</strong> active</span>
      {/if}
    </div>
  </header>

  <div class="card-body">
    {#if loading}
      <div class="roster-skeleton" role="status" aria-label="Loading agent roster...">
        {#each [1, 2, 3, 4] as _}
          <div class="sk-tier">
            <div class="sk-block" style="height:9px;width:56px;margin-bottom:5px"></div>
            <div class="sk-chips">
              {#each [1, 2, 3, 4, 5, 6] as _}
                <div class="sk-block sk-chip-ph"></div>
              {/each}
            </div>
          </div>
        {/each}
      </div>
    {:else}
      <div class="roster-body" transition:fade={{ duration: 150 }}>
        {#each TIERS as tier}
          {@const agents = tierAgents(tier)}
          {@const cfg = TIER_CFG[tier]}
          <div class="tier-section">
            <div class="tier-header" aria-label="{cfg.label} tier — {agents.length} agents">
              <span class="tier-dot" style="background:{cfg.color}" aria-hidden="true"></span>
              <span class="tier-label" style="color:{cfg.color}">{cfg.label}</span>
              <span class="tier-count">{agents.length}</span>
            </div>
            <div class="chips-row" aria-label="{cfg.label} agents">
              {#each agents as agent}
                {@const used = usedSet.has(agent.name)}
                {@const dc = DOMAIN_COLOR[agent.domain] ?? 'var(--os-border-default)'}
                <button
                  class="agent-chip"
                  class:used
                  class:unused={!used}
                  style="--dc:{dc}"
                  aria-label="{agent.name}{used ? ', active in plans' : ', idle'}"
                  onmouseenter={() => { hoverName = agent.name; }}
                  onmouseleave={() => { hoverName = null; }}
                  onfocus={() => { hoverName = agent.name; }}
                  onblur={() => { hoverName = null; }}
                >{agent.label}</button>
              {/each}
            </div>
          </div>
        {/each}
      </div>

      <!-- Hover info bar -->
      {#if hoverAgent}
        {@const ag = hoverAgent}
        {@const dc = DOMAIN_COLOR[ag.domain] ?? 'var(--os-border-default)'}
        {@const isUsed = usedSet.has(ag.name)}
        <div class="info-bar" role="tooltip" transition:fade={{ duration: 80 }}>
          <span class="ib-name">{ag.name}</span>
          <span class="ib-sep" aria-hidden="true">/</span>
          <span class="ib-tier" style="color:{TIER_CFG[ag.tier].color}">{ag.tier}</span>
          <span class="ib-sep" aria-hidden="true">/</span>
          <span class="ib-domain" style="color:{dc}">{ag.domain}</span>
          <span class="ib-status" class:ib-active={isUsed} class:ib-idle={!isUsed}>
            {isUsed ? 'active' : 'idle'}
          </span>
        </div>
      {/if}
    {/if}
  </div>
</section>

<style>
  /* ── Card shell (identical to AgentHeatmap) ───────────────────────────── */
  .card {
    background: var(--mais-bg-elevated-soft);
    border: 1px solid var(--db-card-border);
    border-radius: var(--mais-radius-md);
    overflow: hidden;
    /* Prevent flex parent from squishing this card below natural height */
    flex-shrink: 0;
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
  .badge-blue { background: rgba(30,144,255,.15); color: var(--mais-blue); }

  .roster-stats { display: flex; gap: var(--mais-space-2); }
  .stat-pill { font-size: var(--mais-text-xs); color: var(--db-text-mute); }

  .card-body {
    padding: var(--mais-space-3) var(--mais-space-4);
  }

  /* ── Skeleton ─────────────────────────────────────────────────────────── */
  @keyframes sk-shimmer {
    0%   { background-position: -300px 0; }
    100% { background-position: calc(300px + 100%) 0; }
  }
  .sk-block {
    background: linear-gradient(
      90deg,
      var(--db-border-sub) 25%,
      rgba(255,255,255,.06) 50%,
      var(--db-border-sub) 75%
    );
    background-size: 300px 100%;
    animation: sk-shimmer 1.5s ease-in-out infinite;
    border-radius: 3px;
  }
  .roster-skeleton { display: flex; flex-direction: row; gap: 10px; }
  .sk-tier { flex: 1; display: flex; flex-direction: column; gap: 4px; }
  .sk-chips { display: flex; flex-wrap: wrap; gap: 3px; }
  .sk-chip-ph { width: 52px; height: 24px; border-radius: 4px; }

  /* ── Roster body — 4 tier columns side by side ───────────────────────── */
  .roster-body {
    display: flex;
    flex-direction: row;
    gap: 14px;
    align-items: flex-start;
  }

  .tier-section {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .tier-header {
    display: flex;
    align-items: center;
    gap: 5px;
  }
  .tier-dot {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    flex-shrink: 0;
  }
  .tier-label {
    font-size: 9px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }
  .tier-count {
    font-size: 9px;
    color: var(--db-text-faint);
    margin-left: 2px;
  }

  /* ── Chips ────────────────────────────────────────────────────────────── */
  .chips-row {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }

  .agent-chip {
    display: inline-flex;
    align-items: center;
    font-family: 'DM Mono', 'Fira Code', 'Courier New', monospace;
    font-size: 11px;
    font-weight: 500;
    padding: 4px 8px;
    border-radius: 4px;
    border: 1px solid rgba(255,255,255,.07);
    border-left: 2px solid var(--dc, var(--os-border-default));
    background: rgba(255,255,255,.03);
    color: var(--db-text);
    cursor: default;
    line-height: 1.5;
    transition: opacity .1s, background .1s, box-shadow .1s;
    white-space: nowrap;
  }
  .agent-chip.used {
    background: rgba(255,255,255,.06);
    border-color: rgba(255,255,255,.10);
    border-left: 2px solid var(--dc, var(--os-border-default));
  }
  .agent-chip.unused {
    opacity: 0.42;
  }
  .agent-chip:hover,
  .agent-chip:focus-visible {
    opacity: 1;
    background: rgba(255,255,255,.10);
    box-shadow: 0 0 0 1px var(--dc, var(--os-border-default));
    outline: none;
  }

  /* ── Hover info bar — in-flow, below the roster columns ────────────── */
  .info-bar {
    margin-top: 8px;
    background: var(--mais-bg-elevated);
    border: 1px solid var(--db-card-border);
    border-radius: 4px;
    padding: 3px 10px;
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 10px;
    pointer-events: none;
    z-index: var(--z-dropdown);
    white-space: nowrap;
    overflow: hidden;
  }
  .ib-name {
    color: var(--db-text);
    font-weight: 600;
    font-family: 'DM Mono', monospace;
    font-size: 9.5px;
    overflow: hidden;
    text-overflow: ellipsis;
    flex-shrink: 1;
    min-width: 0;
  }
  .ib-sep { color: var(--db-text-faint); flex-shrink: 0; }
  .ib-tier { font-size: 9.5px; flex-shrink: 0; }
  .ib-domain { font-size: 9.5px; flex-shrink: 0; }
  .ib-status {
    font-size: 9px;
    font-weight: 700;
    padding: 1px 5px;
    border-radius: 100px;
    margin-left: auto;
    flex-shrink: 0;
  }
  .ib-active { background: var(--os-success-subtle); color: var(--mais-green); }
  .ib-idle   { background: rgba(255,255,255,.06); color: var(--db-text-faint); }

  @media (prefers-reduced-motion: reduce) {
    .agent-chip { transition: none; }
    .sk-block { animation: none; }
  }
</style>
