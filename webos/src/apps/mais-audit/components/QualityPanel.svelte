<script lang="ts">
  /**
   * QualityPanel - Quality tools integration panel
   *
   * Displays real quality metrics sourced from QualityAdapter via runState.qualityData.
   * Shows: coverage, test pyramid. Empty state guides user to run Quick Refresh.
   */
  import type { EventBus } from '../../../ipc/types';
  import type { AuditRunState, AuditOrchestrator } from '../domain/audit-model';

  interface Props {
    bus: EventBus;
    runState: AuditRunState;
    orchestrator: AuditOrchestrator | null;
  }
  const { bus: _bus, runState, orchestrator }: Props = $props();

  // Quality metrics from real port data — $derived so they update reactively
  const coverage = $derived(
    runState.qualityData?.coverage ?? { lines: 0, functions: 0, branches: 0, statements: 0 }
  );

  const pyramidData = $derived(
    runState.qualityData?.pyramid ?? { unit: 0, integration: 0, e2e: 0 }
  );

  const totalTests = $derived(
    runState.qualityData?.testCount ?? 0
  );

  // Quality metrics (from findings)
  const qualityFindings = $derived(runState.findings.filter(f => f.category === 'quality'));

  const hasData = $derived(runState.qualityData !== null);

  let panelError = $state<string | null>(null);

  /**
   * Invoke a quality tool through the orchestrator (hexagonal compliance).
   * Routes through QualityPort.runQualityTool() with real commands.
   */
  async function invokeQualityTool(tool: string) {
    if (!orchestrator) {
      panelError = 'Orchestrator not available. Run Quick Refresh first.';
      return;
    }

    panelError = null;
    try {
      const result = await orchestrator.runQualityTool(tool);
      if (import.meta.env.DEV) {
        console.log('[QualityPanel] Quality tool result:', tool, result.ok);
      }
    } catch (err) {
      panelError = err instanceof Error
        ? err.message
        : `Quality tool "${tool}" failed`;
    }
  }
</script>

<div class="quality-panel">
  {#if runState.status === 'running' || runState.status === 'pending'}
    <div class="loading-banner" role="status" aria-live="polite">
      Loading quality metrics...
    </div>
  {:else if !hasData && runState.status === 'idle'}
    <div class="empty-state-banner">
      Run Quick Refresh to load quality metrics.
    </div>
  {/if}

  <!-- Test Pyramid -->
  <section class="section">
    <h3>Test Pyramid{totalTests > 0 ? ` (${totalTests} total)` : ''}</h3>
    {#if !hasData}
      <p class="empty-hint">No data available — run Quick Refresh</p>
    {:else}
      <div class="pyramid-container">
        <div class="pyramid">
          <div class="pyramid-level e2e" style="--width: {Math.max(pyramidData.e2e * 10, 10)}%">
            <span class="level-label">E2E</span>
            <span class="level-count">{pyramidData.e2e}</span>
          </div>
          <div class="pyramid-level integration" style="--width: {Math.max(pyramidData.integration * 5, 20)}%">
            <span class="level-label">Integration</span>
            <span class="level-count">{pyramidData.integration}</span>
          </div>
          <div class="pyramid-level unit" style="--width: {Math.max(Math.min(pyramidData.unit * 2, 100), 30)}%">
            <span class="level-label">Unit</span>
            <span class="level-count">{pyramidData.unit}</span>
          </div>
        </div>
        <div class="pyramid-ideal">
          <p>Ideal: 60-70% unit / 20-30% integration / 10% E2E</p>
        </div>
      </div>
    {/if}
  </section>

  <!-- Coverage -->
  <section class="section">
    <h3>Code Coverage</h3>
    {#if !hasData}
      <p class="empty-hint">No coverage data — run Quick Refresh</p>
    {:else}
    <div class="coverage-grid">
      <div class="coverage-item">
        <div class="coverage-ring" style="--percent: {coverage.lines}">
          <span class="coverage-value">{coverage.lines}%</span>
        </div>
        <span class="coverage-label">Lines</span>
      </div>
      <div class="coverage-item">
        <div class="coverage-ring" style="--percent: {coverage.functions}">
          <span class="coverage-value">{coverage.functions}%</span>
        </div>
        <span class="coverage-label">Functions</span>
      </div>
      <div class="coverage-item">
        <div class="coverage-ring" style="--percent: {coverage.branches}">
          <span class="coverage-value">{coverage.branches}%</span>
        </div>
        <span class="coverage-label">Branches</span>
      </div>
      <div class="coverage-item">
        <div class="coverage-ring" style="--percent: {coverage.statements}">
          <span class="coverage-value">{coverage.statements}%</span>
        </div>
        <span class="coverage-label">Statements</span>
      </div>
    </div>
    <p class="coverage-threshold">Gate: lines ≥ 80%, functions ≥ 75%, branches ≥ 50%</p>
    {/if}
  </section>

  <!-- Quality Findings -->
  <section class="section">
    <h3>Quality Findings ({qualityFindings.length})</h3>
    {#if qualityFindings.length > 0}
      <div class="findings-list">
        {#each qualityFindings.slice(0, 10) as finding}
          <div class="finding-item" class:critical={finding.severity === 'critical'}>
            <span class="finding-severity">{finding.severity}</span>
            <span class="finding-message">{finding.message}</span>
            {#if finding.location}
              <span class="finding-location">{finding.location.file}</span>
            {/if}
          </div>
        {/each}
      </div>
    {:else}
      <p class="empty-hint">No quality findings from this audit run</p>
    {/if}
  </section>

  {#if panelError}
    <div class="inline-error" role="alert">
      {panelError}
    </div>
  {/if}

  <!-- Tools -->
  <section class="section tools">
    <h3>Quality Tools</h3>
    <div class="tools-grid">
      <button class="tool-btn" onclick={() => invokeQualityTool('flaky-detection')}>
        Detect Flaky Tests
      </button>
      <button class="tool-btn" onclick={() => invokeQualityTool('mutation-testing')}>
        Mutation Testing
      </button>
      <button class="tool-btn" onclick={() => invokeQualityTool('duplicate-tests')}>
        Find Duplicate Tests
      </button>
      <button class="tool-btn" onclick={() => invokeQualityTool('bug-patterns')}>
        Bug Patterns Scan
      </button>
    </div>
  </section>
</div>

<style>
  .loading-banner {
    padding: 12px 16px;
    background: var(--os-wash-accent);
    border: 1px solid var(--os-border-subtle);
    border-radius: 8px;
    color: var(--os-text-secondary);
    font-size: 0.875rem;
    text-align: center;
  }

  .empty-state-banner {
    padding: 12px 16px;
    background: var(--mais-bg-elevated);
    border: 1px solid var(--mais-border);
    border-radius: 8px;
    color: var(--mais-text-dim);
    font-size: 0.875rem;
    text-align: center;
  }

  .quality-panel {
    display: flex;
    flex-direction: column;
    gap: 20px;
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

  .pyramid-container {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .pyramid {
    display: flex;
    flex-direction: column;
    gap: 4px;
    align-items: center;
  }

  .pyramid-level {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 8px 16px;
    border-radius: 4px;
    background: var(--mais-accent);
    color: white;
    width: var(--width, 50%);
    min-width: 80px;
    font-size: 0.875rem;
    transition: width 0.3s ease;
  }

  .pyramid-level.e2e { background: var(--os-error); }
  .pyramid-level.integration { background: var(--os-warning); }
  .pyramid-level.unit { background: var(--os-success); }

  .level-label {
    font-weight: 600;
  }

  .level-count {
    font-weight: 700;
  }

  .pyramid-ideal {
    font-size: 0.75rem;
    color: var(--mais-text-mute);
    text-align: center;
  }

  .coverage-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 16px;
  }

  .coverage-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }

  .coverage-ring {
    width: 64px;
    height: 64px;
    border-radius: 50%;
    background: conic-gradient(
      var(--mais-accent) calc(var(--percent) * 3.6deg),
      var(--mais-border) calc(var(--percent) * 3.6deg)
    );
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .coverage-ring::before {
    content: '';
    width: 48px;
    height: 48px;
    background: var(--mais-bg-elevated);
    border-radius: 50%;
    position: absolute;
  }

  .coverage-value {
    position: relative;
    font-size: 0.875rem;
    font-weight: 600;
  }

  .coverage-label {
    font-size: 0.75rem;
    color: var(--mais-text-dim);
  }

  .coverage-threshold {
    margin-top: 12px;
    font-size: 0.75rem;
    color: var(--mais-text-mute);
  }

  .findings-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .finding-item {
    display: flex;
    gap: 12px;
    padding: 8px 12px;
    background: var(--mais-bg);
    border-radius: 6px;
    border-left: 3px solid var(--mais-border);
  }

  .finding-item.critical {
    border-left-color: var(--mais-error);
    background: rgba(239, 68, 68, 0.05);
  }

  .finding-severity {
    font-size: 0.625rem;
    text-transform: uppercase;
    font-weight: 600;
    padding: 2px 6px;
    border-radius: 4px;
    background: var(--mais-border);
  }

  .finding-message {
    flex: 1;
    font-size: 0.875rem;
  }

  .finding-location {
    font-size: 0.75rem;
    color: var(--mais-text-mute);
  }

  .empty-hint {
    color: var(--mais-text-mute);
    font-size: 0.875rem;
    text-align: center;
    padding: 16px;
  }

  .inline-error {
    padding: 12px 16px;
    background: var(--os-wash-error);
    border: 1px solid var(--os-error);
    border-radius: 8px;
    color: var(--mais-error);
    font-size: 0.875rem;
  }

  .tools-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
  }

  .tool-btn {
    padding: 12px;
    background: var(--mais-bg);
    border: 1px solid var(--mais-border);
    border-radius: 6px;
    color: var(--mais-text);
    font-size: 0.875rem;
    cursor: pointer;
    transition: all 0.15s;
  }

  .tool-btn:hover {
    background: var(--mais-border);
    border-color: var(--mais-accent);
  }
</style>
