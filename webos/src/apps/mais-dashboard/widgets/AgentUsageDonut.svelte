<script lang="ts">
  // G-XX: Agent Usage Donut — top-5 agents by execution count from agentMemory.json
  import { onMount, onDestroy } from 'svelte';
  import { fade } from 'svelte/transition';
  import { getMaisRoot } from '../../../services/MaisPathService';
  import { optionalFileReadUrl } from '../../../services/FsReadUrl';
  import { normalizeAgentMemoryEntries, parseVersionedJsonText } from '../../../lib/persistence/versioned-data';

  const CX = 54;
  const CY = 54;
  const R = 38;
  const CIRCUMFERENCE = 2 * Math.PI * R;
  const GAP_PX = 3;

  // SVG stroke colors for donut segments — must be static hex (CSS var() not valid in SVG attribute).
  // Values derived from --mais-* brand tokens: cyan / green / amber / purple / sky.
  const AGENT_COLORS = ['#00BFFF', '#32CD32', '#FFCC44', '#A78BFA', '#87CEEB'];

  interface AgentEntry { name: string; count: number; color: string; }
  interface Segment { agent: AgentEntry; dasharray: string; dashoffset: number; }

  let agents = $state<AgentEntry[]>([]);
  let segments = $state<Segment[]>([]);
  let loading = $state(true);
  let totalCount = $state(0);

  const FIXTURE_AGENTS: AgentEntry[] = [
    { name: 'mais_front_one',    count: 42, color: '#00BFFF' },
    { name: 'mais_back_one',     count: 35, color: '#32CD32' },
    { name: 'mais_qa_one',       count: 28, color: '#FFCC44' },
    { name: 'mais_sec_one',      count: 19, color: '#A78BFA' },
    { name: 'mais_tech_excell',  count: 14, color: '#87CEEB' },
  ];
  const REAL_DATA_THRESHOLD = 5; // min entries before hiding fixture

  const POLL_INTERVAL_MS = 90_000; // graceful degradation fallback
  let pollTimer: ReturnType<typeof setInterval> | null = null;

  async function loadData(): Promise<void> {
    try {
      const res = await fetch(optionalFileReadUrl(`${getMaisRoot()}/.claude/Memory/agentMemory.json`));
      const json = await res.json() as { ok: boolean; data?: string };
      if (json.ok && json.data) {
        const entries = normalizeAgentMemoryEntries(parseVersionedJsonText(json.data));
        const realEntries = entries.filter(e => e.agent && e.agent !== 'context.test' && e.agent !== 'test-agent');
        if (realEntries.length >= REAL_DATA_THRESHOLD) {
          const counts = new Map<string, number>();
          for (const e of realEntries) {
            const agentName = e.agent;
            if (!agentName) continue;
            counts.set(agentName, (counts.get(agentName) ?? 0) + 1);
          }
          const sorted = [...counts.entries()]
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5);
          totalCount = sorted.reduce((s, [, c]) => s + c, 0);
          agents = sorted.map(([name, count], i) => ({
            name,
            count,
            color: AGENT_COLORS[i % AGENT_COLORS.length],
          }));
        } else {
          // Sparse real data — use fixture until memory is populated
          agents = FIXTURE_AGENTS;
          totalCount = FIXTURE_AGENTS.reduce((s, a) => s + a.count, 0);
        }
      }
    } catch {
      agents = FIXTURE_AGENTS;
      totalCount = FIXTURE_AGENTS.reduce((s, a) => s + a.count, 0);
    }
    // Build donut segments — same math as TierDonut (GAP_PX fixed pixels)
    if (agents.length > 0 && totalCount > 0) {
      const arcs = agents.map(a => (a.count / totalCount) * CIRCUMFERENCE);
      let cum = 0;
      segments = agents.map((agent, i) => {
        const arc = arcs[i];
        const dash = Math.max(0, arc - GAP_PX);
        const seg: Segment = {
          agent,
          dasharray: `${dash} ${CIRCUMFERENCE - dash}`,
          dashoffset: -cum,
        };
        cum += arc;
        return seg;
      });
    }
    loading = false;
  }

  onMount(async () => {
    await loadData();
    pollTimer = setInterval(() => { void loadData(); }, POLL_INTERVAL_MS);
  });

  onDestroy(() => {
    if (pollTimer !== null) clearInterval(pollTimer);
  });
</script>

<section class="card usage-card" aria-labelledby="usage-title">
  <header class="card-header">
    <h3 id="usage-title" class="card-title">Agent Usage</h3>
    <span class="badge badge-blue">G-AU</span>
  </header>

  <div class="card-body">
    {#if loading}
      <div class="sk-donut-wrap" role="status" aria-label="Loading...">
        <div class="sk-block sk-circle"></div>
        <div class="sk-legend">
          {#each [1,2,3,4,5] as _}
            <div class="sk-legend-row">
              <div class="sk-block sk-dot"></div>
              <div class="sk-block" style="height:10px;flex:1"></div>
              <div class="sk-block" style="height:10px;width:20px"></div>
            </div>
          {/each}
        </div>
      </div>
    {:else if agents.length === 0}
      <p class="empty-msg">No agent executions yet.</p>
    {:else}
      <div class="donut-wrap" role="img" aria-label="Agent usage donut: top {agents.length} agents" transition:fade={{ duration: 150 }}>
        <svg width="108" height="108" viewBox="0 0 108 108" aria-hidden="true">
          <!-- Track -->
          <circle cx={CX} cy={CY} r={R} fill="none" style="stroke: var(--db-border-sub)" stroke-width="14"/>
          <!-- Segments -->
          {#each segments as seg}
            <circle
              cx={CX} cy={CY} r={R}
              fill="none"
              stroke={seg.agent.color}
              stroke-width="14"
              stroke-dasharray={seg.dasharray}
              stroke-dashoffset={seg.dashoffset}
              transform="rotate(-90 {CX} {CY})"
              opacity="0.88"
            />
          {/each}
          <!-- Center text -->
          <text x={CX} y={CY - 5} text-anchor="middle" font-size="18" font-weight="700" style="fill: var(--db-text)" font-family="'DM Sans', sans-serif">{totalCount}</text>
          <text x={CX} y={CY + 10} text-anchor="middle" font-size="9" style="fill: var(--db-text-mute)" font-family="'DM Sans', sans-serif">runs</text>
        </svg>

        <ul class="agent-legend" aria-label="Agent usage legend">
          {#each agents as agent}
            <li class="agent-row">
              <span class="agent-dot" style="background:{agent.color}"></span>
              <span class="agent-name">{agent.name.replace('mais_', '')}</span>
              <span class="agent-count">{agent.count}</span>
            </li>
          {/each}
        </ul>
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
    margin: 0;
  }
  .badge { font-size: 10px; font-weight: 600; padding: 1px 6px; border-radius: 100px; }
  .badge-blue { background: rgba(30, 144, 255, 0.15); color: var(--mais-blue); }

  .card-body { padding: var(--mais-space-3) var(--mais-space-4); }
  .empty-msg { font-size: var(--mais-text-xs); color: var(--db-text-mute); margin: 0; }

  @keyframes sk-shimmer {
    0%   { background-position: -300px 0; }
    100% { background-position: calc(300px + 100%) 0; }
  }
  .sk-block {
    background: linear-gradient(
      90deg,
      var(--db-border-sub) 25%,
      rgba(255,255,255,0.06) 50%,
      var(--db-border-sub) 75%
    );
    background-size: 300px 100%;
    animation: sk-shimmer 1.5s ease-in-out infinite;
    border-radius: 4px;
  }
  .sk-donut-wrap { display: flex; align-items: center; gap: var(--mais-space-4); }
  .sk-circle { width: 108px; height: 108px; border-radius: 50%; flex-shrink: 0; }
  .sk-legend { display: flex; flex-direction: column; gap: var(--mais-space-2); flex: 1; }
  .sk-legend-row { display: grid; grid-template-columns: 8px 1fr auto; gap: var(--mais-space-2); align-items: center; }
  .sk-dot { width: 8px; height: 8px; border-radius: 50%; }

  .donut-wrap {
    display: flex;
    align-items: center;
    gap: var(--mais-space-4);
  }

  .agent-legend {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--mais-space-2);
    flex: 1;
  }
  .agent-row {
    display: grid;
    grid-template-columns: 8px 1fr auto;
    align-items: center;
    gap: var(--mais-space-2);
    font-size: var(--mais-text-xs);
  }
  .agent-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
  .agent-name {
    color: var(--db-text-dim);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .agent-count { font-weight: 700; color: var(--db-text); text-align: right; }

  @media (prefers-reduced-motion: reduce) {
    .sk-block { animation: none; }
  }
</style>
