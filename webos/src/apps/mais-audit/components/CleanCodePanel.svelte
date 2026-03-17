<script lang="ts">
  /**
   * CleanCodePanel - CleanCode compliance audit panel
   *
   * Consumes /api/cleancode/* endpoints:
   * - GET /api/cleancode/health
   * - GET /api/cleancode/violations
   * - GET /api/cleancode/profiles
   */
  import type { EventBus } from '../../../ipc/types';
  import type { AuditRunState, AuditOrchestrator } from '../domain/audit-model';
  import { onMount } from 'svelte';

  interface Props {
    bus: EventBus;
    runState: AuditRunState;
    orchestrator: AuditOrchestrator | null;
  }
  const { bus, runState, orchestrator }: Props = $props();

  // CleanCode data
  let health = $state<{
    score: number;
    grade: string;
    dimensions: Record<string, number>;
    profileCount: number;
    enrichedCount: number;
    violationsCount: number;
  } | null>(null);

  let violations = $state<Array<{
    id: string;
    category: string;
    severity: string;
    type: string;
    message: string;
    file?: string;
    line?: number;
  }>>([]);

  let profiles = $state<Array<{
    id: string;
    stack: string;
    completeness_score?: number;
  }>>([]);

  let loading = $state(true);
  let error = $state<string | null>(null);
  let filterSeverity = $state<string>('all');

  async function loadCleanCodeData() {
    loading = true;
    error = null;

    try {
      const [healthRes, violationsRes, profilesRes] = await Promise.all([
        fetch('/api/cleancode/health'),
        fetch('/api/cleancode/violations'),
        fetch('/api/cleancode/profiles')
      ]);

      if (healthRes.ok) {
        const data = await healthRes.json();
        health = data.data;
      }

      if (violationsRes.ok) {
        const data = await violationsRes.json();
        violations = data.data?.violations ?? [];
      }

      if (profilesRes.ok) {
        const data = await profilesRes.json();
        profiles = data.data?.profiles ?? data.data ?? [];
      }
    } catch (err) {
      error = err instanceof Error ? err.message : 'Failed to load CleanCode data';
    } finally {
      loading = false;
    }
  }

  onMount(loadCleanCodeData);

  // Filtered violations
  const filteredViolations = $derived(() => {
    if (filterSeverity === 'all') return violations;
    return violations.filter(v => v.severity.toLowerCase() === filterSeverity);
  });

  // Grade color
  const gradeColor = $derived(() => {
    if (!health) return 'var(--mais-text-mute)';
    const g = health.grade;
    if (g === 'A') return '#22c55e';
    if (g === 'B') return '#84cc16';
    if (g === 'C') return '#eab308';
    if (g === 'D') return '#f97316';
    return '#ef4444';
  });
</script>

<div class="cleancode-panel">
  {#if loading}
    <div class="loading-state">Loading CleanCode data...</div>
  {:else if error}
    <div class="error-state">
      <p>{error}</p>
      <button onclick={loadCleanCodeData}>Retry</button>
    </div>
  {:else}
    <!-- Health Score Card -->
    <section class="section score-section">
      <div class="score-card" style="--grade-color: {gradeColor()}">
        <div class="score-grade">{health?.grade ?? '?'}</div>
        <div class="score-details">
          <div class="score-number">{health?.score ?? 0}/100</div>
          <div class="score-label">CleanCode Score</div>
        </div>
      </div>
      <div class="score-stats">
        <div class="stat">
          <span class="stat-value">{health?.profileCount ?? 0}</span>
          <span class="stat-label">Profiles</span>
        </div>
        <div class="stat">
          <span class="stat-value">{health?.enrichedCount ?? 0}</span>
          <span class="stat-label">Enriched</span>
        </div>
        <div class="stat">
          <span class="stat-value">{health?.violationsCount ?? 0}</span>
          <span class="stat-label">Violations</span>
        </div>
      </div>
    </section>

    <!-- Dimensions -->
    {#if health?.dimensions}
      <section class="section">
        <h3>Dimensions</h3>
        <div class="dimensions-grid">
          <div class="dimension">
            <span class="dim-label">Profile Coverage</span>
            <div class="dim-bar">
              <div class="dim-fill" style="width: {health.dimensions.profileCoverage}%"></div>
            </div>
            <span class="dim-value">{health.dimensions.profileCoverage}%</span>
          </div>
          <div class="dimension">
            <span class="dim-label">Enrichment Level</span>
            <div class="dim-bar">
              <div class="dim-fill" style="width: {health.dimensions.enrichmentLevel}%"></div>
            </div>
            <span class="dim-value">{health.dimensions.enrichmentLevel}%</span>
          </div>
          <div class="dimension">
            <span class="dim-label">Violation Rate</span>
            <div class="dim-bar">
              <div class="dim-fill warning" style="width: {health.dimensions.violationRate}%"></div>
            </div>
            <span class="dim-value">{health.dimensions.violationRate}%</span>
          </div>
          <div class="dimension">
            <span class="dim-label">Agent Compliance</span>
            <div class="dim-bar">
              <div class="dim-fill" style="width: {health.dimensions.agentCompliance}%"></div>
            </div>
            <span class="dim-value">{health.dimensions.agentCompliance}%</span>
          </div>
        </div>
      </section>
    {/if}

    <!-- Profiles -->
    <section class="section">
      <h3>Profiles ({profiles.length})</h3>
      <div class="profiles-grid">
        {#each profiles.slice(0, 8) as profile}
          <div class="profile-card">
            <span class="profile-id">{profile.id}</span>
            <span class="profile-stack">{profile.stack}</span>
            {#if profile.completeness_score}
              <div class="completeness">
                <div class="comp-bar">
                  <div class="comp-fill" style="width: {profile.completeness_score}%"></div>
                </div>
                <span>{profile.completeness_score}%</span>
              </div>
            {/if}
          </div>
        {/each}
      </div>
    </section>

    <!-- Violations -->
    <section class="section">
      <div class="violations-header">
        <h3>Violations ({violations.length})</h3>
        <select bind:value={filterSeverity} class="filter-select">
          <option value="all">All severities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
      </div>

      <div class="violations-list">
        {#each filteredViolations().slice(0, 20) as v}
          <div class="violation-row" class:critical={v.severity === 'critical'} class:high={v.severity === 'high'}>
            <span class="v-severity">{v.severity}</span>
            <div class="v-content">
              <span class="v-message">{v.message}</span>
              <span class="v-location">{v.file}:{v.line}</span>
            </div>
            <span class="v-category">{v.category}</span>
          </div>
        {:else}
          <p class="empty-hint">No violations found</p>
        {/each}
      </div>
    </section>
  {/if}
</div>

<style>
  .cleancode-panel {
    display: flex;
    flex-direction: column;
    gap: 20px;
  }

  .loading-state, .error-state {
    padding: 32px;
    text-align: center;
    color: var(--mais-text-dim);
  }

  .error-state {
    color: var(--mais-error);
  }

  .section {
    background: var(--mais-bg-elevated);
    border: 1px solid var(--mais-border);
    border-radius: 8px;
    padding: 16px;
  }

  .section h3 {
    font-size: 0.875rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--mais-text-dim);
    margin: 0 0 12px 0;
  }

  .score-section {
    display: flex;
    gap: 24px;
    align-items: center;
  }

  .score-card {
    display: flex;
    align-items: center;
    gap: 16px;
  }

  .score-grade {
    font-size: 3rem;
    font-weight: 700;
    color: var(--grade-color);
  }

  .score-number {
    font-size: 1.5rem;
    font-weight: 600;
  }

  .score-label {
    font-size: 0.75rem;
    color: var(--mais-text-dim);
    text-transform: uppercase;
  }

  .score-stats {
    display: flex;
    gap: 24px;
  }

  .stat {
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .stat-value {
    font-size: 1.5rem;
    font-weight: 700;
  }

  .stat-label {
    font-size: 0.75rem;
    color: var(--mais-text-dim);
    text-transform: uppercase;
  }

  .dimensions-grid {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .dimension {
    display: grid;
    grid-template-columns: 140px 1fr 48px;
    align-items: center;
    gap: 12px;
  }

  .dim-label {
    font-size: 0.875rem;
  }

  .dim-bar {
    height: 8px;
    background: var(--mais-border);
    border-radius: 4px;
    overflow: hidden;
  }

  .dim-fill {
    height: 100%;
    background: var(--mais-accent);
    border-radius: 4px;
  }

  .dim-fill.warning {
    background: var(--mais-warning);
  }

  .dim-value {
    font-size: 0.75rem;
    font-weight: 600;
    text-align: right;
  }

  .profiles-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
    gap: 12px;
  }

  .profile-card {
    padding: 12px;
    background: var(--mais-bg);
    border-radius: 6px;
    border: 1px solid var(--mais-border);
  }

  .profile-id {
    display: block;
    font-weight: 600;
    font-size: 0.875rem;
  }

  .profile-stack {
    font-size: 0.75rem;
    color: var(--mais-text-dim);
  }

  .completeness {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 8px;
  }

  .comp-bar {
    flex: 1;
    height: 4px;
    background: var(--mais-border);
    border-radius: 2px;
    overflow: hidden;
  }

  .comp-fill {
    height: 100%;
    background: var(--mais-success);
  }

  .violations-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 12px;
  }

  .violations-header h3 {
    margin: 0;
  }

  .filter-select {
    padding: 6px 12px;
    border-radius: 6px;
    border: 1px solid var(--mais-border);
    background: var(--mais-bg);
    color: var(--mais-text);
    font-size: 0.875rem;
  }

  .violations-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
    max-height: 400px;
    overflow-y: auto;
  }

  .violation-row {
    display: flex;
    gap: 12px;
    padding: 10px 12px;
    background: var(--mais-bg);
    border-radius: 6px;
    border-left: 3px solid var(--mais-border);
  }

  .violation-row.critical {
    border-left-color: var(--mais-error);
    background: rgba(239, 68, 68, 0.05);
  }

  .violation-row.high {
    border-left-color: var(--mais-warning);
  }

  .v-severity {
    font-size: 0.625rem;
    text-transform: uppercase;
    font-weight: 600;
    padding: 2px 6px;
    border-radius: 4px;
    background: var(--mais-border);
    color: var(--mais-text-dim);
    white-space: nowrap;
  }

  .v-content {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .v-message {
    font-size: 0.875rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .v-location {
    font-size: 0.75rem;
    color: var(--mais-text-mute);
  }

  .v-category {
    font-size: 0.75rem;
    color: var(--mais-text-dim);
    white-space: nowrap;
  }

  .empty-hint {
    color: var(--mais-text-mute);
    font-size: 0.875rem;
    text-align: center;
    padding: 16px;
  }
</style>
