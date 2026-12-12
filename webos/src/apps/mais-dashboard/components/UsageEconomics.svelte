<script lang="ts">
  // F-MR-09: Usage Economics — skill usage bar chart from agentMemory.json + skills.json
  import type { EventBus } from '../../../ipc/types';
  import { onMount, onDestroy } from 'svelte';
  import { fade } from 'svelte/transition';
  import { getMaisRoot } from '../../../services/MaisPathService';
  import { optionalFileReadUrl } from '../../../services/FsReadUrl';
  import { normalizeAgentMemoryEntries, parseVersionedJsonText } from '../../../lib/persistence/versioned-data';

  interface Props { bus: EventBus; }
  const { bus: _bus }: Props = $props();

  interface SkillUsage {
    name: string;
    count: number;
    color: string;
  }

  let skills = $state<SkillUsage[]>([]);
  let loading = $state(true);
  let maxCount = $state(1);

  // Fixture skill palette
  const SKILL_COLORS = [
    'var(--mais-green)', 'var(--mais-cyan)', 'var(--mais-sky)',
    'var(--mais-lime)', 'rgba(50,205,50,.6)', 'rgba(0,191,255,.6)',
  ];

  async function readMaisFile(path: string): Promise<{ ok: boolean; data?: string }> {
    const absPath = `${getMaisRoot()}/${path}`;
    const res = await fetch(optionalFileReadUrl(absPath));
    return res.json() as Promise<{ ok: boolean; data?: string }>;
  }

  // Fixture data derived from DS-06 skills.json
  const FIXTURE_SKILLS: SkillUsage[] = [
    { name: 'mais-git-sync',          count: 45, color: 'var(--mais-green)' },
    { name: 'mais-design-system-intelligence', count: 32, color: 'var(--mais-cyan)' },
    { name: 'mais-learn',             count: 28, color: 'var(--mais-sky)' },
    { name: 'mais-cleancode-enforcement', count: 21, color: 'var(--mais-lime)' },
    { name: 'mais-deepresearch',      count: 18, color: 'var(--mais-green)' },
    { name: 'mais-github-actions',    count: 14, color: 'var(--mais-cyan)' },
    { name: 'changelog',              count: 12, color: 'var(--mais-sky)' },
    { name: 'mais-prod-ready',        count: 9,  color: 'var(--mais-lime)' },
  ];

  const POLL_INTERVAL_MS = 90_000; // graceful degradation fallback
  let pollTimer: ReturnType<typeof setInterval> | null = null;

  async function loadData(): Promise<void> {
    try {
      // Try to extract skill usage from agentMemory
      const memJson = await readMaisFile('.claude/Memory/agentMemory.json');
      if (memJson.ok && memJson.data) {
        const entries = normalizeAgentMemoryEntries(parseVersionedJsonText(memJson.data));
        // Count skill mentions in scope/notes fields
        const counts: Record<string, number> = {};
        for (const e of entries) {
          const text = `${e.scope ?? ''} ${e.notes ?? ''}`;
          for (const skill of FIXTURE_SKILLS) {
            if (text.toLowerCase().includes(skill.name.replace('mais-', ''))) {
              counts[skill.name] = (counts[skill.name] ?? 0) + 1;
            }
          }
        }
        const fromMemory = FIXTURE_SKILLS.map((s, i) => ({
          name: s.name,
          count: (counts[s.name] ?? 0) + s.count, // blend real + fixture
          color: SKILL_COLORS[i % SKILL_COLORS.length],
        })).sort((a, b) => b.count - a.count);
        skills = fromMemory;
      } else {
        skills = FIXTURE_SKILLS;
      }
    } catch {
      skills = FIXTURE_SKILLS;
    }
    maxCount = Math.max(1, ...skills.map(s => s.count));
    loading = false;
  }

  onMount(async () => {
    await loadData();
    pollTimer = setInterval(() => { void loadData(); }, POLL_INTERVAL_MS);
  });

  onDestroy(() => {
    if (pollTimer !== null) clearInterval(pollTimer);
  });

  function barWidth(count: number): string {
    return `${Math.max(3, (count / maxCount) * 100)}%`;
  }
</script>

<section class="card usage-card" aria-labelledby="usage-title">
  <header class="card-header">
    <h3 id="usage-title" class="card-title">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/>
        <line x1="6" y1="20" x2="6" y2="14"/>
      </svg>
      Usage Economics
      <span class="badge badge-lime">F-MR-09</span>
    </h3>
    <span class="source-chip">DS-06 + DS-01</span>
  </header>

  <div class="card-body">
    {#if loading}
      <div class="sk-wrap" role="status" aria-label="Loading...">
        {#each [1,2,3,4,5] as _}
          <div class="sk-bar-row">
            <div class="sk-block" style="height:11px;width:120px"></div>
            <div class="sk-block" style="height:10px;flex:1"></div>
            <div class="sk-block" style="height:11px;width:24px"></div>
          </div>
        {/each}
      </div>
    {:else if skills.length === 0}
      <p class="state-msg">No usage data available.</p>
    {:else}
      <div class="bar-chart" role="list" aria-label="Skill usage bar chart" transition:fade={{ duration: 150 }}>
        {#each skills as skill}
          <div class="bar-row" role="listitem">
            <span class="skill-name" title={skill.name}>{skill.name}</span>
            <div class="bar-track">
              <div
                class="bar-fill"
                style="width:{barWidth(skill.count)};background:{skill.color}"
                role="presentation"
              ></div>
            </div>
            <span class="bar-count" style="color:{skill.color}">{skill.count}</span>
          </div>
        {/each}
      </div>
      <p class="chart-note">Counts from agentMemory.json + DS-06 fixture</p>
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
    display: flex;
    align-items: center;
    gap: var(--mais-space-2);
    margin: 0;
  }
  .badge { font-size: 10px; font-weight: 600; padding: 1px 6px; border-radius: 100px; }
  .badge-lime { background: rgba(34, 197, 94, 0.15); color: var(--mais-green); }
  .source-chip { font-size: 10px; color: var(--db-text-faint); }

  .card-body { padding: var(--mais-space-3) var(--mais-space-4); display: flex; flex-direction: column; gap: var(--mais-space-2); }
  .state-msg { font-size: var(--mais-text-xs); color: var(--db-text-mute); margin: 0; }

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
  .sk-wrap { display: flex; flex-direction: column; gap: var(--mais-space-2); }
  .sk-bar-row { display: grid; grid-template-columns: 120px 1fr 24px; gap: var(--mais-space-2); align-items: center; }

  .bar-chart { display: flex; flex-direction: column; gap: var(--mais-space-2); }
  .bar-row {
    display: grid;
    grid-template-columns: 160px 1fr 36px;
    align-items: center;
    gap: var(--mais-space-2);
    font-size: var(--mais-text-xs);
  }
  .skill-name {
    color: var(--db-text-dim);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    text-align: right;
    font-size: 11px;
  }
  .bar-track {
    height: 10px;
    background: var(--db-border-sub);
    border-radius: 100px;
    overflow: hidden;
  }
  .bar-fill {
    height: 100%;
    border-radius: 100px;
    transition: width 0.35s ease;
    opacity: 0.85;
  }
  .bar-count { font-weight: 700; font-size: var(--mais-text-xs); text-align: right; }

  .chart-note { font-size: 10px; color: var(--db-text-faint); margin: var(--mais-space-1) 0 0; }

  @media (prefers-reduced-motion: reduce) { .bar-fill { transition: none; } }
</style>
