<script lang="ts">
  /**
   * CleanCodePanel.svelte - FASE 5: DASH-01
   * CleanCode Quality Dashboard for MAIS+ Framework
   *
   * Refactored to hexagonal architecture:
   * - Domain types in domain/cleancode/types.ts
   * - Mapping logic in domain/cleancode/FindingMapper.ts
   * - Reusable components: FindingRow, ProfileSelector, HealthRing, DimensionBars
   * - Extracted styles in cleancode-panel.css
   *
   * LOC reduced from 691 to ~170 via hexagonal extraction
   */
  import type { EventBus } from '../../../ipc/types';
  import { onMount, onDestroy } from 'svelte';
  import { fade } from 'svelte/transition';
  import type {
    HealthScore,
    ProfileSummary,
    ViolationRule,
    TrendData,
    LoadState
  } from '../domain/cleancode/types';
  import FindingRow from './FindingRow.svelte';
  import ProfileSelector from './ProfileSelector.svelte';
  import HealthRing from './HealthRing.svelte';
  import DimensionBars from './DimensionBars.svelte';
  import './cleancode-panel.css';

  interface Props { bus: EventBus; }
  const { bus: _bus }: Props = $props();

  // State
  let loadState = $state<LoadState>('loading');
  let isInitialLoad = $state(true);
  let health = $state<HealthScore | null>(null);
  let profiles = $state<ProfileSummary[]>([]);
  let topViolations = $state<ViolationRule[]>([]);
  let trendData = $state<TrendData | null>(null);
  let error = $state<string | null>(null);
  let lastRefresh = $state<string>('');
  let pollTimer: ReturnType<typeof setInterval> | null = null;

  // Fetch all data in parallel
  async function fetchData(): Promise<void> {
    if (isInitialLoad) loadState = 'loading';
    error = null;

    try {
      const [healthRes, profilesRes, violationsRes, trendRes] = await Promise.all([
        fetch('/api/cleancode/health'),
        fetch('/api/cleancode/profiles'),
        fetch('/api/cleancode/violations'),
        fetch('/api/cleancode/trend')
      ]);

      if (!healthRes.ok) throw new Error(`Health API error: ${healthRes.status}`);
      const healthJson = await healthRes.json() as { ok: boolean; data?: HealthScore };
      if (healthJson.ok && healthJson.data) health = healthJson.data;

      if (!profilesRes.ok) throw new Error(`Profiles API error: ${profilesRes.status}`);
      const profilesJson = await profilesRes.json() as {
        ok: boolean;
        data?: { profiles?: ProfileSummary[] };
      };
      if (profilesJson.ok && profilesJson.data?.profiles) {
        profiles = profilesJson.data.profiles;
      }

      if (!violationsRes.ok) throw new Error(`Violations API error: ${violationsRes.status}`);
      const violationsJson = await violationsRes.json() as {
        ok: boolean;
        data?: { byRule?: ViolationRule[] };
      };
      if (violationsJson.ok && violationsJson.data?.byRule) {
        topViolations = violationsJson.data.byRule.slice(0, 5);
      }

      if (!trendRes.ok) throw new Error(`Trend API error: ${trendRes.status}`);
      const trendJson = await trendRes.json() as {
        ok: boolean;
        data?: { change?: number; changePercent?: number };
      };
      if (trendJson.ok && trendJson.data) {
        trendData = {
          change: trendJson.data.change ?? 0,
          changePercent: trendJson.data.changePercent ?? 0,
        };
      }

      loadState = 'loaded';
      lastRefresh = new Date().toLocaleTimeString();
    } catch (e) {
      error = e instanceof Error ? e.message : 'Failed to load data';
      if (loadState !== 'loaded') loadState = 'error';
    } finally {
      isInitialLoad = false;
    }
  }

  onMount(() => {
    fetchData();
    pollTimer = setInterval(fetchData, 30000);
  });

  onDestroy(() => {
    if (pollTimer) clearInterval(pollTimer);
  });
</script>

<div class="cleancode-panel" aria-label="CleanCode Quality Dashboard">
  <header class="panel-header">
    <h2>CleanCode Quality</h2>
    <div class="header-meta">
      {#if lastRefresh}
        <span class="last-refresh">Last: {lastRefresh}</span>
      {/if}
      <button class="refresh-btn" onclick={fetchData} aria-label="Refresh">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
          <path d="M21 3v5h-5" />
        </svg>
      </button>
    </div>
  </header>

  {#if loadState === 'loading'}
    <div class="sk-panel-grid" role="status" aria-label="Loading...">
      <div class="card sk-card">
        <div class="sk-block" style="height:11px;width:80px;margin-bottom:1rem"></div>
        <div class="sk-block sk-ring"></div>
        {#each [1,2,3,4] as _}
          <div class="sk-block" style="height:8px;margin-top:0.5rem"></div>
        {/each}
      </div>
      <div class="card sk-card">
        <div class="sk-block" style="height:11px;width:80px;margin-bottom:1rem"></div>
        <div class="sk-block" style="height:48px;width:48px;border-radius:50%;margin:0 auto 1rem"></div>
        {#each [1,2,3,4,5] as _}
          <div class="sk-block" style="height:10px;margin-top:0.375rem"></div>
        {/each}
      </div>
      <div class="card sk-card">
        <div class="sk-block" style="height:11px;width:80px;margin-bottom:1rem"></div>
        <div class="sk-block" style="height:22px;width:90px;margin-bottom:0.75rem;border-radius:4px"></div>
        {#each [1,2,3,4,5] as _}
          <div class="sk-block" style="height:32px;margin-top:0.5rem;border-radius:4px"></div>
        {/each}
      </div>
    </div>

  {:else if loadState === 'error'}
    <div class="error-state">
      <span class="error-icon">!</span>
      <span>{error}</span>
    </div>

  {:else}
    <div class="panel-grid" transition:fade={{ duration: 150 }}>
      <section class="card health-card" aria-labelledby="health-title">
        <h3 id="health-title">Health Score</h3>
        {#if health}
          <HealthRing {health} />
          <DimensionBars {health} />
        {:else}
          <p class="no-data">No health data available</p>
        {/if}
      </section>

      <section class="card profiles-card" aria-labelledby="profiles-title">
        <h3 id="profiles-title">Profile Coverage</h3>
        <ProfileSelector {profiles} />
      </section>

      <section class="card violations-card" aria-labelledby="violations-title">
        <h3 id="violations-title">Top Violations</h3>
        {#if trendData}
          <div class="trend-badge" class:positive={trendData.change < 0} class:negative={trendData.change > 0}>
            {#if trendData.change > 0}+{/if}{trendData.change} ({trendData.changePercent}%)
          </div>
        {/if}
        {#if topViolations.length > 0}
          <ul class="violations-list">
            {#each topViolations as finding}
              <FindingRow {finding} />
            {/each}
          </ul>
        {:else}
          <p class="no-data">No violations recorded</p>
        {/if}
      </section>
    </div>
  {/if}
</div>
