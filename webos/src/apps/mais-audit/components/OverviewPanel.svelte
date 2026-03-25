<script lang="ts">
  /**
   * OverviewPanel - Unified health dashboard
   *
   * Aggregates health scores from:
   * - Token health (40% weight)
   * - CleanCode compliance (60% weight)
   *
   * Shows 4 dimension bars + overall grade ring.
   */
  import type { EventBus } from '../../../ipc/types';
  import type { AuditRunState, AuditOrchestrator } from '../domain/audit-model';

  interface Props {
    bus: EventBus;
    runState: AuditRunState;
    orchestrator: AuditOrchestrator | null;
  }
  const { bus: _bus, runState, orchestrator: _orchestrator }: Props = $props();

  // Derived values from runState
  const healthScore = $derived(runState.healthScore);
  const findings = $derived(runState.findings);

  // Count findings by severity
  const severityCounts = $derived({
    critical: findings.filter(f => f.severity === 'critical').length,
    high: findings.filter(f => f.severity === 'high').length,
    medium: findings.filter(f => f.severity === 'medium').length,
    low: findings.filter(f => f.severity === 'low').length
  });

  // Health grade color — $derived produces the value directly (not a function)
  const gradeColor = $derived(
    !healthScore
      ? 'var(--mais-text-mute)'
      : healthScore.grade === 'A' ? 'var(--os-success)'
      : healthScore.grade === 'B' ? 'var(--mais-lime)'
      : healthScore.grade === 'C' ? 'var(--mais-warning)'
      : healthScore.grade === 'D' ? 'var(--mais-orange)'
      : 'var(--os-error)'
  );

  // Dimensions for bars
  const dimensions = $derived(healthScore?.dimensions ?? {
    tokens: 0,
    cleanCode: 0,
    quality: 0,
    security: 0
  });
</script>

<div class="overview-panel">
  {#if runState.status === 'running' || runState.status === 'pending'}
    <div class="loading-banner" role="status" aria-live="polite">
      Running audit... Health score will update when complete.
    </div>
  {/if}

  {#if !healthScore}
    <div class="empty-state">
      <div class="empty-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </div>
      <p>No audit data yet</p>
      <p class="hint">Click "Quick Refresh" to run an audit</p>
    </div>
  {:else}
    <!-- Overall Score Ring -->
    <div class="score-section" aria-label="Overall health score: {healthScore.overall} out of 100, grade {healthScore.grade}">
      <div class="score-ring" style="--grade-color: {gradeColor}" role="img" aria-hidden="true">
        <svg viewBox="0 0 120 120" class="ring-svg">
          <circle cx="60" cy="60" r="54" class="ring-bg" />
          <circle
            cx="60"
            cy="60"
            r="54"
            class="ring-fill"
            stroke-dasharray="{339.292 * healthScore.overall / 100} 339.292"
          />
        </svg>
        <div class="score-content">
          <span class="score-value">{healthScore.overall}</span>
          <span class="score-grade">{healthScore.grade}</span>
        </div>
      </div>
      <div class="score-label">Overall Health Score</div>
    </div>

    <!-- Dimension Bars -->
    <div class="dimensions-section">
      <h3>Health Dimensions</h3>
      <div class="dimension-bars">
        <div class="dimension-bar">
          <div class="dimension-label">
            <span>Tokens</span>
            <span class="dimension-value">{dimensions.tokens}%</span>
          </div>
          <div class="bar-track">
            <div class="bar-fill tokens" style="width: {dimensions.tokens}%"></div>
          </div>
        </div>

        <div class="dimension-bar">
          <div class="dimension-label">
            <span>CleanCode</span>
            <span class="dimension-value">{dimensions.cleanCode}%</span>
          </div>
          <div class="bar-track">
            <div class="bar-fill cleancode" style="width: {dimensions.cleanCode}%"></div>
          </div>
        </div>

        <div class="dimension-bar">
          <div class="dimension-label">
            <span>Quality</span>
            <span class="dimension-value">{dimensions.quality}%</span>
          </div>
          <div class="bar-track">
            <div class="bar-fill quality" style="width: {dimensions.quality}%"></div>
          </div>
        </div>

        <div class="dimension-bar">
          <div class="dimension-label">
            <span>Security</span>
            <span class="dimension-value">{dimensions.security}%</span>
          </div>
          <div class="bar-track">
            <div class="bar-fill security" style="width: {dimensions.security}%"></div>
          </div>
        </div>
      </div>
    </div>

    <!-- Findings Summary -->
    <div class="findings-section">
      <h3>Findings Summary</h3>
      <div class="findings-grid" aria-live="polite" role="group" aria-label="Findings by severity">
        <div class="finding-card critical">
          <span class="finding-count">{severityCounts.critical}</span>
          <span class="finding-label">Critical</span>
        </div>
        <div class="finding-card high">
          <span class="finding-count">{severityCounts.high}</span>
          <span class="finding-label">High</span>
        </div>
        <div class="finding-card medium">
          <span class="finding-count">{severityCounts.medium}</span>
          <span class="finding-label">Medium</span>
        </div>
        <div class="finding-card low">
          <span class="finding-count">{severityCounts.low}</span>
          <span class="finding-label">Low</span>
        </div>
      </div>
    </div>
  {/if}
</div>

<style>
  .overview-panel {
    display: flex;
    flex-direction: column;
    gap: 24px;
    padding: 8px;
  }

  .loading-banner {
    padding: 12px 16px;
    background: var(--os-wash-accent);
    border: 1px solid var(--os-border-subtle);
    border-radius: 8px;
    color: var(--os-text-secondary);
    font-size: 0.875rem;
    text-align: center;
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

  .score-section {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
  }

  .score-ring {
    position: relative;
    width: 120px;
    height: 120px;
  }

  .ring-svg {
    width: 100%;
    height: 100%;
    transform: rotate(-90deg);
  }

  .ring-bg {
    fill: none;
    stroke: var(--mais-border);
    stroke-width: 8;
  }

  .ring-fill {
    fill: none;
    stroke: var(--grade-color, var(--mais-accent));
    stroke-width: 8;
    stroke-linecap: round;
    transition: stroke-dasharray 0.5s ease;
  }

  .score-content {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
  }

  .score-value {
    font-size: 2rem;
    font-weight: 700;
    line-height: 1;
  }

  .score-grade {
    font-size: 1.25rem;
    font-weight: 600;
    color: var(--grade-color, var(--mais-accent));
  }

  .score-label {
    font-size: 0.875rem;
    color: var(--mais-text-dim);
  }

  .dimensions-section h3,
  .findings-section h3 {
    font-size: 0.875rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--mais-text-dim);
    margin: 0 0 12px 0;
  }

  .dimension-bars {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .dimension-bar {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .dimension-label {
    display: flex;
    justify-content: space-between;
    font-size: 0.875rem;
  }

  .dimension-value {
    font-weight: 600;
    color: var(--mais-text);
  }

  .bar-track {
    height: 8px;
    background: var(--mais-border);
    border-radius: 4px;
    overflow: hidden;
  }

  .bar-fill {
    height: 100%;
    border-radius: 4px;
    transition: width 0.5s ease;
  }

  .bar-fill.tokens { background: var(--os-info); }
  .bar-fill.cleancode { background: var(--os-success); }
  .bar-fill.quality { background: var(--mais-purple); }
  .bar-fill.security { background: var(--mais-warning); }

  .findings-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 12px;
  }

  .finding-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 16px;
    border-radius: 8px;
    background: var(--mais-bg-elevated);
    border: 1px solid var(--mais-border);
  }

  .finding-card.critical { border-left: 4px solid var(--os-error); }
  .finding-card.high { border-left: 4px solid var(--mais-orange); }
  .finding-card.medium { border-left: 4px solid var(--mais-warning); }
  .finding-card.low { border-left: 4px solid var(--os-success); }

  .finding-count {
    font-size: 1.5rem;
    font-weight: 700;
  }

  .finding-card.critical .finding-count { color: var(--os-error); }
  .finding-card.high .finding-count { color: var(--mais-orange); }
  .finding-card.medium .finding-count { color: var(--mais-warning); }
  .finding-card.low .finding-count { color: var(--os-success); }

  .finding-label {
    font-size: 0.75rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--mais-text-dim);
  }

  @media (max-width: 600px) {
    .findings-grid {
      grid-template-columns: repeat(2, 1fr);
    }
  }
</style>
