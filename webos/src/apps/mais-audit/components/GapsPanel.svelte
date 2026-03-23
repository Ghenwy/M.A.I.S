<script lang="ts">
  /**
   * GapsPanel - LLM-driven gap detection results
   *
   * Displays gaps, drifts, and recommendations from LLM analysis.
   * Only populated when runState.llmAnalysis exists.
   */
  import type { EventBus } from '../../../ipc/types';
  import type { AuditRunState, AuditOrchestrator } from '../domain/audit-model';

  interface Props {
    bus: EventBus;
    runState: AuditRunState;
    orchestrator: AuditOrchestrator | null;
  }
  const { bus: _bus, runState, orchestrator: _orchestrator }: Props = $props();

  // LLM analysis data
  const llmAnalysis = $derived(runState.llmAnalysis);

  // LLM error detection
  const llmError = $derived(
    runState.error && runState.error.startsWith('LLM analysis failed:')
      ? runState.error
      : null
  );

  // Filter state
  let filterType = $state<string>('all');

  // Filtered gaps
  const filteredGaps = $derived(() => {
    if (!llmAnalysis) return [];
    if (filterType === 'all') return llmAnalysis.gaps;
    return llmAnalysis.gaps.filter(g => g.type === filterType);
  });

  // Gap type icons
  const gapTypeIcons: Record<string, string> = {
    missing_feature: '📦',
    missing_test: '🧪',
    missing_doc: '📄',
    missing_error_handling: '⚠️',
    architectural_gap: '🏗️'
  };

  // Drift type icons
  const driftTypeIcons: Record<string, string> = {
    config_drift: '⚙️',
    schema_drift: '📊',
    api_drift: '🔌',
    dependency_drift: '📦'
  };
</script>

<div class="gaps-panel">
  {#if !llmAnalysis}
    <div class="empty-state">
      <div class="empty-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      </div>
      {#if llmError}
        <p class="error-message">{llmError}</p>
        <p class="hint">Check LLM connectivity and try "Deep Analysis" again</p>
      {:else}
        <p>No LLM analysis data</p>
        <p class="hint">Run "Deep Analysis" to detect gaps and drifts</p>
      {/if}
    </div>
  {:else}
    <!-- Summary -->
    <section class="section summary-section" aria-label="Gap analysis summary">
      <div class="summary-cards" aria-live="polite">
        <div class="summary-card gaps">
          <span class="summary-count">{llmAnalysis.gaps.length}</span>
          <span class="summary-label">Gaps Found</span>
        </div>
        <div class="summary-card drifts">
          <span class="summary-count">{llmAnalysis.drifts.length}</span>
          <span class="summary-label">Drifts Detected</span>
        </div>
        <div class="summary-card recommendations">
          <span class="summary-count">{llmAnalysis.recommendations.length}</span>
          <span class="summary-label">Recommendations</span>
        </div>
      </div>
      {#if llmAnalysis.summary}
        <p class="llm-summary">{llmAnalysis.summary}</p>
      {/if}
    </section>

    <!-- Gaps -->
    <section class="section">
      <div class="section-header">
        <h3 id="gaps-heading">Gaps</h3>
        <label for="filter-gap-type" class="sr-only">Filter gap type</label>
        <select id="filter-gap-type" bind:value={filterType} class="filter-select" aria-labelledby="gaps-heading">
          <option value="all">All types</option>
          <option value="missing_feature">Missing Features</option>
          <option value="missing_test">Missing Tests</option>
          <option value="missing_doc">Missing Docs</option>
          <option value="missing_error_handling">Error Handling</option>
          <option value="architectural_gap">Architecture</option>
        </select>
      </div>

      <div class="gaps-list">
        {#each filteredGaps() as gap}
          <div class="gap-card" class:critical={gap.severity === 'critical'} class:high={gap.severity === 'high'}>
            <div class="gap-header">
              <span class="gap-type">{gapTypeIcons[gap.type] ?? '❓'} {gap.type.replace(/_/g, ' ')}</span>
              <span class="gap-severity">{gap.severity}</span>
            </div>
            <p class="gap-description">{gap.description}</p>
            {#if gap.location}
              <span class="gap-location">📍 {gap.location}</span>
            {/if}
            {#if gap.impact}
              <p class="gap-impact">Impact: {gap.impact}</p>
            {/if}
            {#if gap.suggestedFix}
              <div class="gap-fix">
                <span class="fix-label">Suggested Fix:</span>
                <p class="fix-content">{gap.suggestedFix}</p>
              </div>
            {/if}
          </div>
        {:else}
          <p class="empty-hint">No gaps matching filter</p>
        {/each}
      </div>
    </section>

    <!-- Drifts -->
    {#if llmAnalysis.drifts.length > 0}
      <section class="section">
        <h3>Drifts ({llmAnalysis.drifts.length})</h3>
        <div class="drifts-list">
          {#each llmAnalysis.drifts as drift}
            <div class="drift-card">
              <div class="drift-header">
                <span class="drift-type">{driftTypeIcons[drift.type] ?? '🔄'} {drift.type.replace(/_/g, ' ')}</span>
                <span class="drift-severity">{drift.severity}</span>
              </div>
              <p class="drift-description">{drift.description}</p>
              <div class="drift-comparison">
                <div class="drift-expected">
                  <span class="comparison-label">Expected</span>
                  <code>{drift.expected}</code>
                </div>
                <div class="drift-arrow">→</div>
                <div class="drift-actual">
                  <span class="comparison-label">Actual</span>
                  <code>{drift.actual}</code>
                </div>
              </div>
            </div>
          {/each}
        </div>
      </section>
    {/if}
  {/if}
</div>

<style>
  .gaps-panel {
    display: flex;
    flex-direction: column;
    gap: 20px;
  }

  .empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 48px;
    text-align: center;
    color: var(--mais-text-dim);
  }

  .empty-icon {
    width: 64px;
    height: 64px;
    margin-bottom: 16px;
    opacity: 0.5;
  }

  .hint {
    font-size: 0.875rem;
    color: var(--mais-text-mute);
    margin-top: 8px;
  }

  .error-message {
    color: var(--mais-error);
    font-weight: 500;
    margin: 0 0 4px 0;
  }

  .section {
    background: var(--mais-bg-elevated);
    border: 1px solid var(--mais-border);
    border-radius: 8px;
    padding: 16px;
  }

  .section h3, .section-header h3 {
    font-size: 0.875rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--mais-text-dim);
    margin: 0;
  }

  .section-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 12px;
  }

  .summary-section {
    background: linear-gradient(135deg, var(--mais-blue) 0%, var(--mais-indigo) 100%);
    color: var(--mais-white);
  }

  .summary-cards {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 16px;
    margin-bottom: 12px;
  }

  .summary-card {
    text-align: center;
  }

  .summary-count {
    display: block;
    font-size: 2rem;
    font-weight: 700;
  }

  .summary-label {
    font-size: 0.75rem;
    text-transform: uppercase;
    opacity: 0.8;
  }

  .llm-summary {
    font-size: 0.875rem;
    margin: 0;
    opacity: 0.9;
  }

  .filter-select {
    padding: 6px 12px;
    border-radius: 6px;
    border: 1px solid var(--mais-border);
    background: var(--mais-bg);
    color: var(--mais-text);
    font-size: 0.75rem;
  }

  .gaps-list, .drifts-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-top: 12px;
  }

  .gap-card, .drift-card {
    padding: 16px;
    background: var(--mais-bg);
    border-radius: 8px;
    border-left: 4px solid var(--mais-border);
  }

  .gap-card.critical {
    border-left-color: var(--os-error);
    background: var(--os-wash-error);
  }

  .gap-card.high {
    border-left-color: var(--mais-orange);
    background: var(--os-wash-warning);
  }

  .gap-header, .drift-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
  }

  .gap-type, .drift-type {
    font-size: 0.875rem;
    font-weight: 600;
    text-transform: capitalize;
  }

  .gap-severity, .drift-severity {
    font-size: 0.625rem;
    text-transform: uppercase;
    font-weight: 600;
    padding: 2px 8px;
    border-radius: 4px;
    background: var(--mais-border);
  }

  .gap-description, .drift-description {
    margin: 0 0 8px 0;
    font-size: 0.875rem;
    line-height: 1.5;
  }

  .gap-location {
    font-size: 0.75rem;
    color: var(--mais-text-dim);
  }

  .gap-impact {
    font-size: 0.8125rem;
    color: var(--mais-text-dim);
    margin: 8px 0 0 0;
  }

  .gap-fix {
    margin-top: 12px;
    padding: 12px;
    background: var(--mais-bg-elevated);
    border-radius: 6px;
  }

  .fix-label {
    font-size: 0.75rem;
    font-weight: 600;
    text-transform: uppercase;
    color: var(--mais-success);
    display: block;
    margin-bottom: 4px;
  }

  .fix-content {
    margin: 0;
    font-size: 0.875rem;
    color: var(--mais-text);
  }

  .drift-comparison {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-top: 12px;
    padding: 12px;
    background: var(--mais-bg-elevated);
    border-radius: 6px;
  }

  .drift-expected, .drift-actual {
    flex: 1;
  }

  .comparison-label {
    display: block;
    font-size: 0.625rem;
    text-transform: uppercase;
    color: var(--mais-text-mute);
    margin-bottom: 4px;
  }

  .drift-arrow {
    font-size: 1.25rem;
    color: var(--mais-warning);
  }

  code {
    font-family: 'JetBrains Mono', monospace;
    font-size: 0.8125rem;
    background: var(--mais-border);
    padding: 2px 6px;
    border-radius: 4px;
    display: inline-block;
    word-break: break-all;
  }

  .empty-hint {
    color: var(--mais-text-mute);
    font-size: 0.875rem;
    text-align: center;
    padding: 16px;
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }
</style>
