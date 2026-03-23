<script lang="ts">
  /**
   * CleanCodePanel - CleanCode compliance audit panel
   *
   * Consumes /api/cleancode/* endpoints:
   * - GET /api/cleancode/health
   * - GET /api/cleancode/violations
   * - GET /api/cleancode/profiles
   *
   * TODO(P3): Refactor to use CleanCodeAdapter instead of direct endpoint calls.
   * This component bypasses the hexagonal adapter layer (AP-FRONT-HEX-001).
   */
  import type { EventBus } from '../../../ipc/types';
  import type { AuditRunState, AuditOrchestrator } from '../domain/audit-model';
  import { onMount } from 'svelte';
  import { fetchWithCsrf } from '../../../services/CsrfService';
  import ScoreCard from './cleancode/ScoreCard.svelte';
  import DimensionsGrid from './cleancode/DimensionsGrid.svelte';
  import ProfilesGrid from './cleancode/ProfilesGrid.svelte';
  import ViolationsList from './cleancode/ViolationsList.svelte';
  import './cleancode/cleancode-panel.css';

  interface Props {
    bus: EventBus;
    runState: AuditRunState;
    orchestrator: AuditOrchestrator | null;
  }
  const { bus: _bus, runState: _runState, orchestrator: _orchestrator }: Props = $props();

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

  async function loadCleanCodeData() {
    loading = true;
    error = null;

    try {
      const [healthRes, violationsRes, profilesRes] = await Promise.all([
        fetchWithCsrf('/api/cleancode/health'),
        fetchWithCsrf('/api/cleancode/violations'),
        fetchWithCsrf('/api/cleancode/profiles')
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
    <section class="section">
      <ScoreCard
        grade={health?.grade ?? '?'}
        score={health?.score ?? 0}
        profileCount={health?.profileCount ?? 0}
        enrichedCount={health?.enrichedCount ?? 0}
        violationsCount={health?.violationsCount ?? 0}
      />
    </section>

    <!-- Dimensions -->
    {#if health?.dimensions}
      <section class="section">
        <h3>Dimensions</h3>
        <DimensionsGrid dimensions={health.dimensions} />
      </section>
    {/if}

    <!-- Profiles -->
    <section class="section">
      <h3>Profiles ({profiles.length})</h3>
      <ProfilesGrid {profiles} />
    </section>

    <!-- Violations -->
    <section class="section">
      <ViolationsList {violations} />
    </section>
  {/if}
</div>
