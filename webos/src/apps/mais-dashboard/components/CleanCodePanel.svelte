<script lang="ts">
  /**
   * CleanCodePanel.svelte - FASE 5: DASH-01
   * CleanCode Quality Dashboard for MAIS+ Framework
   *
   * Sections:
   *   1. Health Score ring (0-100) - 4 dimensions x 25 pts
   *   2. Profile Coverage - stacks vs profiles
   *   3. Top 5 Violations - trending
   *   4. Agent Compliance - table with scores
   *   5. Violation Trend - sparkline
   */
  import type { EventBus } from '../../../ipc/types';
  import { onMount, onDestroy } from 'svelte';
  import { fade } from 'svelte/transition';

  interface Props { bus: EventBus; }
  const { bus: _bus }: Props = $props();

  // Health score data
  interface HealthScore {
    score: number;
    grade: string;
    dimensions: {
      profileCoverage: number;
      enrichmentLevel: number;
      violationRate: number;
      agentCompliance: number;
    };
  }

  // Profile data
  interface ProfileSummary {
    id: string;
    version: string;
    tier: string;
    completeness_score: number;
    anti_patterns_count: number;
    last_verified: string;
  }

  // Violation data
  interface ViolationRule {
    rule_id: string;
    count: number;
    severity: string;
    examples: Array<{ file?: string; line?: number; message?: string }>;
  }

  // State
  let loadState = $state<'loading' | 'loaded' | 'error'>('loading');
  let isInitialLoad = $state(true);
  let health = $state<HealthScore | null>(null);
  let profiles = $state<ProfileSummary[]>([]);
  let topViolations = $state<ViolationRule[]>([]);
  let trendData = $state<{ change: number; changePercent: number } | null>(null);
  let error = $state<string | null>(null);
  let lastRefresh = $state<string>('');
  let pollTimer: ReturnType<typeof setInterval> | null = null;

  // Color mapping for grades
  const gradeColors: Record<string, string> = {
    A: 'var(--mais-green)',
    B: 'var(--mais-lime)',
    C: 'var(--mais-amber)',
    D: 'var(--mais-orange)',
    F: 'var(--os-error)',
  };

  // Health ring SVG parameters
  const RING_SIZE = 140;
  const RING_STROKE = 10;
  const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
  const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

  function calculateRingOffset(score: number): number {
    return RING_CIRCUMFERENCE - (score / 100) * RING_CIRCUMFERENCE;
  }

  // SVG stroke colors — CSS var() not valid in SVG stroke attribute.
  // Values match --mais-* brand tokens: green / lime / amber / orange / error.
  function getHealthColor(score: number): string {
    if (score >= 90) return '#32CD32'; // --mais-green
    if (score >= 75) return '#7FFF00'; // --mais-lime
    if (score >= 50) return '#FFCC44'; // --mais-amber
    if (score >= 25) return '#F97316'; // --mais-orange
    return '#E63946';                  // --os-error (light)
  }

  function getHealthLabel(score: number): string {
    if (score >= 90) return 'Elite';
    if (score >= 75) return 'Fuerte';
    if (score >= 50) return 'Desarrollo';
    if (score >= 25) return 'Critico';
    return 'Alerta';
  }

  // Fetch all data
  async function fetchData(): Promise<void> {
    if (isInitialLoad) loadState = 'loading';
    error = null;

    try {
      // Fetch health
      const healthRes = await fetch('/api/cleancode/health');
      if (!healthRes.ok) {
        throw new Error(`Health API error: ${healthRes.status}`);
      }
      const healthJson = await healthRes.json() as { ok: boolean; data?: HealthScore };
      if (healthJson.ok && healthJson.data) {
        health = healthJson.data;
      }

      // Fetch profiles
      const profilesRes = await fetch('/api/cleancode/profiles');
      if (!profilesRes.ok) {
        throw new Error(`Profiles API error: ${profilesRes.status}`);
      }
      const profilesJson = await profilesRes.json() as {
        ok: boolean;
        data?: { profiles?: ProfileSummary[] };
      };
      if (profilesJson.ok && profilesJson.data?.profiles) {
        profiles = profilesJson.data.profiles;
      }

      // Fetch violations
      const violationsRes = await fetch('/api/cleancode/violations');
      if (!violationsRes.ok) {
        throw new Error(`Violations API error: ${violationsRes.status}`);
      }
      const violationsJson = await violationsRes.json() as {
        ok: boolean;
        data?: { byRule?: ViolationRule[] };
      };
      if (violationsJson.ok && violationsJson.data?.byRule) {
        topViolations = violationsJson.data.byRule.slice(0, 5);
      }

      // Fetch trend
      const trendRes = await fetch('/api/cleancode/trend');
      if (!trendRes.ok) {
        throw new Error(`Trend API error: ${trendRes.status}`);
      }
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
    // Poll every 30s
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
      <!-- Health Score Ring -->
      <section class="card health-card" aria-labelledby="health-title">
        <h3 id="health-title">Health Score</h3>
        {#if health}
          <div class="health-ring-container">
            <svg width={RING_SIZE} height={RING_SIZE} class="health-ring">
              <circle
                cx={RING_SIZE / 2}
                cy={RING_SIZE / 2}
                r={RING_RADIUS}
                fill="none"
                stroke="var(--db-sunken, rgba(255,255,255,0.1))"
                stroke-width={RING_STROKE}
              />
              <circle
                cx={RING_SIZE / 2}
                cy={RING_SIZE / 2}
                r={RING_RADIUS}
                fill="none"
                stroke={getHealthColor(health.score)}
                stroke-width={RING_STROKE}
                stroke-linecap="round"
                stroke-dasharray={RING_CIRCUMFERENCE}
                stroke-dashoffset={calculateRingOffset(health.score)}
                transform={`rotate(-90 ${RING_SIZE / 2} ${RING_SIZE / 2})`}
              />
            </svg>
            <div class="health-score-text">
              <span class="score-value">{health.score}</span>
              <span class="score-grade" style="color: {gradeColors[health.grade] || 'var(--os-text-muted)'}">
                {health.grade}
              </span>
              <span class="score-label">{getHealthLabel(health.score)}</span>
            </div>
          </div>

          <div class="dimension-bars">
            <div class="dimension">
              <span class="dim-label">Profile Coverage</span>
              <div class="dim-bar">
                <div class="dim-fill" style="width: {health.dimensions.profileCoverage}%"></div>
              </div>
              <span class="dim-value">{health.dimensions.profileCoverage}/25</span>
            </div>
            <div class="dimension">
              <span class="dim-label">Enrichment Level</span>
              <div class="dim-bar">
                <div class="dim-fill" style="width: {health.dimensions.enrichmentLevel}%"></div>
              </div>
              <span class="dim-value">{health.dimensions.enrichmentLevel}/25</span>
            </div>
            <div class="dimension">
              <span class="dim-label">Violation Rate</span>
              <div class="dim-bar">
                <div class="dim-fill" style="width: {health.dimensions.violationRate}%"></div>
              </div>
              <span class="dim-value">{health.dimensions.violationRate}/25</span>
            </div>
            <div class="dimension">
              <span class="dim-label">Agent Compliance</span>
              <div class="dim-bar">
                <div class="dim-fill" style="width: {health.dimensions.agentCompliance}%"></div>
              </div>
              <span class="dim-value">{health.dimensions.agentCompliance}/25</span>
            </div>
          </div>
        {:else}
          <p class="no-data">No health data available</p>
        {/if}
      </section>

      <!-- Profile Coverage -->
      <section class="card profiles-card" aria-labelledby="profiles-title">
        <h3 id="profiles-title">Profile Coverage</h3>
        <div class="profiles-summary">
          <span class="big-number">{profiles.length}</span>
          <span class="label">Profiles</span>
        </div>
        <div class="profiles-list">
          {#each profiles.slice(0, 8) as profile}
            <div class="profile-item" title="{profile.id} - {profile.version}">
              <span class="profile-id">{profile.id}</span>
              <span class="profile-tier">{profile.tier}</span>
              <div class="profile-completeness" style="width: {profile.completeness_score}%"></div>
            </div>
          {/each}
        </div>
        {#if profiles.length > 8}
          <span class="more-link">+{profiles.length - 8} more</span>
        {/if}
      </section>

      <!-- Top Violations -->
      <section class="card violations-card" aria-labelledby="violations-title">
        <h3 id="violations-title">Top Violations</h3>
        {#if trendData}
          <div class="trend-badge" class:positive={trendData.change < 0} class:negative={trendData.change > 0}>
            {#if trendData.change > 0}+{/if}{trendData.change} ({trendData.changePercent}%)
          </div>
        {/if}
        {#if topViolations.length > 0}
          <ul class="violations-list">
            {#each topViolations as v}
              <li class="violation-item">
                <span class="rule-id">{v.rule_id}</span>
                <span class="rule-count">{v.count}</span>
                <span class="severity-badge severity-{v.severity.toLowerCase()}">{v.severity}</span>
              </li>
            {/each}
          </ul>
        {:else}
          <p class="no-data">No violations recorded</p>
        {/if}
      </section>
    </div>
  {/if}
</div>

<style>
  .cleancode-panel {
    padding: 1rem;
    color: var(--db-text, rgba(255, 255, 255, 0.92));
  }

  .panel-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1rem;
  }

  .panel-header h2 {
    margin: 0;
    font-size: 1.25rem;
    font-weight: 600;
  }

  .header-meta {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }

  .last-refresh {
    font-size: 0.75rem;
    color: var(--db-text-dim, rgba(255, 255, 255, 0.7));
  }

  .refresh-btn {
    background: none;
    border: 1px solid var(--db-border, rgba(255, 255, 255, 0.12));
    border-radius: 4px;
    padding: 0.25rem;
    cursor: pointer;
    color: var(--db-text-dim, rgba(255, 255, 255, 0.7));
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .refresh-btn:hover {
    background: var(--db-hover, rgba(255, 255, 255, 0.05));
  }

  .loading-state,
  .error-state {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.75rem;
    padding: 2rem;
    color: var(--db-text-dim, rgba(255, 255, 255, 0.7));
  }

  .spinner {
    width: 20px;
    height: 20px;
    border: 2px solid var(--db-border, rgba(255, 255, 255, 0.12));
    border-top-color: var(--mais-blue, #1e90ff);
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
  }

  @keyframes spin {
    to { transform: rotate(360deg); }
  }

  .error-state {
    color: var(--os-error, #ef4444);
  }

  .error-icon {
    font-weight: bold;
    font-size: 1.25rem;
  }

  .panel-grid {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 1rem;
  }

  @media (max-width: 900px) {
    .panel-grid {
      grid-template-columns: 1fr 1fr;
    }
  }

  @media (max-width: 600px) {
    .panel-grid {
      grid-template-columns: 1fr;
    }
  }

  .card {
    background: var(--mais-bg-elevated, rgba(16, 16, 40, 0.95));
    border: 1px solid var(--db-card-border, rgba(30, 144, 255, 0.22));
    border-radius: 8px;
    padding: 1rem;
  }

  .card h3 {
    margin: 0 0 0.75rem;
    font-size: 0.875rem;
    font-weight: 500;
    color: var(--db-text-dim, rgba(255, 255, 255, 0.7));
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  /* Health Card */
  .health-card {
    grid-column: span 1;
  }

  .health-ring-container {
    position: relative;
    display: flex;
    justify-content: center;
    margin-bottom: 1rem;
  }

  .health-score-text {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    text-align: center;
  }

  .score-value {
    display: block;
    font-size: 2rem;
    font-weight: 700;
    line-height: 1;
  }

  .score-grade {
    display: block;
    font-size: 1.25rem;
    font-weight: 600;
    margin-top: 0.25rem;
  }

  .score-label {
    display: block;
    font-size: 0.75rem;
    color: var(--db-text-dim, rgba(255, 255, 255, 0.7));
    margin-top: 0.25rem;
  }

  .dimension-bars {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .dimension {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 0.5rem;
    align-items: center;
  }

  .dim-label {
    font-size: 0.75rem;
    color: var(--db-text-dim, rgba(255, 255, 255, 0.7));
  }

  .dim-bar {
    grid-column: 1 / -1;
    height: 4px;
    background: var(--db-sunken, rgba(0, 0, 0, 0.18));
    border-radius: 2px;
    overflow: hidden;
  }

  .dim-fill {
    height: 100%;
    background: var(--mais-blue, #1e90ff);
    border-radius: 2px;
    transition: width 0.3s ease;
  }

  .dim-value {
    font-size: 0.625rem;
    color: var(--db-text-mute, rgba(255, 255, 255, 0.62));
    text-align: right;
  }

  /* Profiles Card */
  .profiles-summary {
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-bottom: 1rem;
  }

  .big-number {
    font-size: 2.5rem;
    font-weight: 700;
    color: var(--mais-cyan, #00bfff);
  }

  .label {
    font-size: 0.75rem;
    color: var(--db-text-dim, rgba(255, 255, 255, 0.7));
  }

  .profiles-list {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
  }

  .profile-item {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.375rem 0;
    font-size: 0.75rem;
    position: relative;
  }

  .profile-id {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .profile-tier {
    font-size: 0.625rem;
    padding: 0.125rem 0.375rem;
    background: var(--db-sunken, rgba(0, 0, 0, 0.18));
    border-radius: 3px;
  }

  .profile-completeness {
    height: 2px;
    background: var(--mais-green, #22c55e);
    position: absolute;
    bottom: 0;
    left: 0;
  }

  .more-link {
    font-size: 0.75rem;
    color: var(--mais-blue, #1e90ff);
    margin-top: 0.5rem;
    display: block;
    text-align: center;
  }

  /* Violations Card */
  .trend-badge {
    display: inline-block;
    font-size: 0.75rem;
    padding: 0.25rem 0.5rem;
    border-radius: 4px;
    margin-bottom: 0.75rem;
    background: var(--db-sunken, rgba(0, 0, 0, 0.18));
  }

  .trend-badge.positive {
    background: var(--os-success-subtle);
    color: var(--os-success);
  }

  .trend-badge.negative {
    background: var(--os-error-subtle);
    color: var(--os-error);
  }

  .violations-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .violation-item {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.75rem;
    padding: 0.5rem;
    background: var(--db-sunken, rgba(0, 0, 0, 0.18));
    border-radius: 4px;
  }

  .rule-id {
    flex: 1;
    font-family: monospace;
    font-size: 0.6875rem;
  }

  .rule-count {
    font-weight: 600;
    color: var(--mais-cyan, #00bfff);
  }

  .severity-badge {
    font-size: 0.625rem;
    padding: 0.125rem 0.375rem;
    border-radius: 3px;
    text-transform: uppercase;
  }

  .severity-critical { background: var(--os-error-subtle); color: var(--os-error); }
  .severity-high { background: var(--os-warning-subtle); color: var(--os-warning); }
  .severity-medium { background: var(--os-warning-subtle); color: var(--os-warning-text); }
  .severity-low { background: var(--os-success-subtle); color: var(--os-success); }
  .severity-info { background: var(--os-info-subtle); color: var(--os-info); }

  .no-data {
    color: var(--db-text-mute, rgba(255, 255, 255, 0.62));
    font-size: 0.875rem;
    text-align: center;
    padding: 1rem;
  }

  @keyframes sk-shimmer {
    0%   { background-position: -300px 0; }
    100% { background-position: calc(300px + 100%) 0; }
  }
  .sk-block {
    background: linear-gradient(90deg, var(--db-border-sub, rgba(255,255,255,0.08)) 25%, rgba(255,255,255,0.06) 50%, var(--db-border-sub, rgba(255,255,255,0.08)) 75%);
    background-size: 300px 100%;
    animation: sk-shimmer 1.5s ease-in-out infinite;
    border-radius: 4px;
  }
  .sk-panel-grid {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 1rem;
  }
  .sk-card { padding: 1rem; }
  .sk-ring { width: 100px; height: 100px; border-radius: 50%; margin: 0 auto 1rem; }

  @media (prefers-reduced-motion: reduce) {
    .sk-block { animation: none; }
  }
</style>
