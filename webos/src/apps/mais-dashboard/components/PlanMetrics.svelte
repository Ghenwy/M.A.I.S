<script lang="ts">
  // G-8: Plan Metrics — summary cards for overview tab
  interface PlanMetricsData {
    total_plans: number;
    by_status: Record<string, number>;
    by_scope: Record<string, number>;
    approval_rate: number;
    avg_time_to_plan: number;
    avg_confidence: number;
    top_agents: Array<{ agent: string; count: number }>;
    intent_distribution: Record<string, number>;
  }

  interface Props {
    metrics: PlanMetricsData | null;
    totalPlans: number;
  }
  const { metrics, totalPlans }: Props = $props();

  const statusColors: Record<string, string> = {
    completed: 'var(--mais-green)',
    in_progress: 'var(--mais-blue)',
    awaiting_approval: 'var(--mais-gold, #FFD700)',
    cancelled: 'var(--mais-red, #ef4444)',
  };
</script>

<div class="metrics-grid">
  <!-- Total Plans -->
  <div class="metric-card">
    <div class="metric-icon" style="background: rgba(167, 139, 250, 0.15); color: var(--mais-purple);">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
        <polyline points="14 2 14 8 20 8"/>
      </svg>
    </div>
    <div class="metric-content">
      <span class="metric-value">{totalPlans}</span>
      <span class="metric-label">Total Plans</span>
    </div>
  </div>

  <!-- Approval Rate -->
  <div class="metric-card">
    <div class="metric-icon" style="background: var(--os-success-subtle);">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--mais-green)" stroke-width="2">
        <polyline points="20 6 9 17 4 12"/>
      </svg>
    </div>
    <div class="metric-content">
      <span class="metric-value">{metrics ? Math.round(metrics.approval_rate * 100) : 0}%</span>
      <span class="metric-label">Approval Rate</span>
    </div>
  </div>

  <!-- Avg Confidence -->
  <div class="metric-card">
    <div class="metric-icon" style="background: var(--os-accent-subtle);">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--mais-blue)" stroke-width="2">
        <path d="M12 2a10 10 0 1 0 10 10"/>
        <path d="M12 12l4-4"/>
        <circle cx="12" cy="12" r="2"/>
      </svg>
    </div>
    <div class="metric-content">
      <span class="metric-value">{metrics ? metrics.avg_confidence.toFixed(1) : '0.0'}</span>
      <span class="metric-label">Avg Confidence</span>
    </div>
  </div>

  <!-- Avg Time to Plan -->
  <div class="metric-card">
    <div class="metric-icon" style="background: rgba(251, 191, 36, 0.15); color: var(--mais-amber);">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="12" cy="12" r="10"/>
        <polyline points="12 6 12 12 16 14"/>
      </svg>
    </div>
    <div class="metric-content">
      <span class="metric-value">{metrics ? metrics.avg_time_to_plan.toFixed(1) : 0}s</span>
      <span class="metric-label">Avg Plan Time</span>
    </div>
  </div>

  <!-- Status Distribution -->
  {#if metrics?.by_status}
    <div class="metric-card metric-card-wide">
      <h4 class="metric-title">Status Distribution</h4>
      <div class="status-bars">
        {#each Object.entries(metrics.by_status) as [status, count]}
          <div class="status-row">
            <span class="status-label">{status.replace('_', ' ')}</span>
            <div class="status-bar-wrap">
              <div
                class="status-bar-fill"
                style="width: {totalPlans > 0 ? (count / totalPlans) * 100 : 0}%; background: {statusColors[status] || 'var(--db-text-mute)'}"
              ></div>
            </div>
            <span class="status-count">{count}</span>
          </div>
        {/each}
      </div>
    </div>
  {/if}

  <!-- Top Agents -->
  {#if metrics?.top_agents && metrics.top_agents.length > 0}
    <div class="metric-card metric-card-wide">
      <h4 class="metric-title">Top Agents by Plans</h4>
      <ul class="top-agents-list">
        {#each metrics.top_agents.slice(0, 5) as item, i}
          <li class="top-agent-item">
            <span class="agent-rank">#{i + 1}</span>
            <span class="agent-name">{item.agent.replace('mais_', '')}</span>
            <span class="agent-count">{item.count} plans</span>
          </li>
        {/each}
      </ul>
    </div>
  {/if}
</div>

<style>
  .metrics-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: var(--mais-space-3);
  }

  .metric-card {
    background: var(--mais-bg-elevated);
    border: 1px solid var(--db-border-sub);
    border-radius: var(--mais-radius-sm);
    padding: var(--mais-space-3);
    display: flex;
    align-items: center;
    gap: var(--mais-space-3);
  }

  .metric-card-wide {
    grid-column: span 2;
    flex-direction: column;
    align-items: stretch;
  }

  .metric-icon {
    width: 36px;
    height: 36px;
    border-radius: var(--mais-radius-sm);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .metric-content {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .metric-value {
    font-family: 'DM Sans', sans-serif;
    font-size: var(--mais-text-lg);
    font-weight: 700;
    color: var(--db-text);
    line-height: 1.2;
  }

  .metric-label {
    font-size: var(--mais-text-xs);
    color: var(--db-text-mute);
  }

  .metric-title {
    font-family: 'DM Sans', sans-serif;
    font-size: var(--mais-text-xs);
    font-weight: 600;
    color: var(--db-text-dim);
    margin: 0 0 var(--mais-space-2) 0;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  .status-bars {
    display: flex;
    flex-direction: column;
    gap: var(--mais-space-2);
  }

  .status-row {
    display: grid;
    grid-template-columns: 100px 1fr 40px;
    align-items: center;
    gap: var(--mais-space-2);
  }

  .status-label {
    font-size: var(--mais-text-xs);
    color: var(--db-text-dim);
    text-transform: capitalize;
  }

  .status-bar-wrap {
    height: 6px;
    background: var(--db-sunken);
    border-radius: 3px;
    overflow: hidden;
  }

  .status-bar-fill {
    height: 100%;
    border-radius: 3px;
    transition: width 0.3s;
  }

  .status-count {
    font-size: var(--mais-text-xs);
    font-weight: 600;
    color: var(--db-text);
    text-align: right;
  }

  .top-agents-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--mais-space-1);
  }

  .top-agent-item {
    display: grid;
    grid-template-columns: 24px 1fr auto;
    align-items: center;
    gap: var(--mais-space-2);
    padding: var(--mais-space-1) 0;
  }

  .agent-rank {
    font-size: var(--mais-text-xs);
    color: var(--db-text-faint);
    font-weight: 600;
  }

  .agent-name {
    font-size: var(--mais-text-xs);
    color: var(--db-text);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .agent-count {
    font-size: var(--mais-text-xs);
    color: var(--mais-purple);
    font-weight: 600;
  }

  @media (prefers-reduced-motion: reduce) {
    .sk-block { animation: none; }
  }
</style>
