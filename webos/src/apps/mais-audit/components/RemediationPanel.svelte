<script lang="ts">
  /**
   * RemediationPanel - Actionable fixes panel
   *
   * Displays prioritized recommendations from LLM analysis.
   * Each recommendation has: priority, action, impact, effort, category.
   */
  import type { EventBus } from '../../../ipc/types';
  import type { AuditRunState, AuditOrchestrator } from '../domain/audit-model';
  interface Props {
    bus: EventBus;
    runState: AuditRunState;
    orchestrator: AuditOrchestrator | null;
  }
  const { bus, runState, orchestrator: _orchestrator }: Props = $props();

  // Recommendations from LLM analysis
  const recommendations = $derived(runState.llmAnalysis?.recommendations ?? []);

  // Findings grouped by category
  const findingsByCategory = $derived(() => {
    const grouped: Record<string, typeof runState.findings> = {};
    for (const f of runState.findings) {
      const cat = f.category;
      if (!grouped[cat]) grouped[cat] = [];
      grouped[cat].push(f);
    }
    return grouped;
  });

  // Sort recommendations by priority
  const sortedRecommendations = $derived(
    [...recommendations].sort((a, b) => a.priority - b.priority)
  );

  // Filter state
  let filterEffort = $state<string>('all');
  let selectedCategory = $state<string>('all');

  // Deferred recommendations tracked by priority (used as unique key)
  let deferredPriorities = $state<Set<number>>(new Set());

  // Filtered recommendations (excludes deferred)
  const filteredRecommendations = $derived(() => {
    let result = sortedRecommendations.filter(r => !deferredPriorities.has(r.priority));
    if (filterEffort !== 'all') {
      result = result.filter(r => r.effort === filterEffort);
    }
    if (selectedCategory !== 'all') {
      result = result.filter(r => r.category === selectedCategory);
    }
    return result;
  });

  // Handler: Apply Fix - emit event via bus with recommendation data
  function handleApplyFix(rec: typeof recommendations[number]): void {
    bus.emit('audit:apply-fix', rec);
  }

  // Handler: Defer - add to deferred set and emit event
  function handleDefer(rec: typeof recommendations[number]): void {
    deferredPriorities = new Set([...deferredPriorities, rec.priority]);
    bus.emit('audit:defer', rec);
  }

  // Category icons
  const categoryIcons: Record<string, string> = {
    cleancode: '✨',
    quality: '🛡️',
    security: '🔒',
    token: '📊',
    gap: '🔍',
    drift: '🔄'
  };

  // Effort colors (design token references)
  const effortColors: Record<string, string> = {
    low: 'var(--os-success)',
    medium: 'var(--os-warning)',
    high: 'var(--os-error)'
  };

  // Stats
  const stats = $derived({
    total: recommendations.length,
    lowEffort: recommendations.filter(r => r.effort === 'low').length,
    mediumEffort: recommendations.filter(r => r.effort === 'medium').length,
    highEffort: recommendations.filter(r => r.effort === 'high').length
  });
</script>

<div class="remediation-panel">
  {#if recommendations.length === 0}
    <div class="empty-state">
      <div class="empty-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M11 4a2 2 0 114 0v1a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-1a2 2 0 100 4h1a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-1a2 2 0 10-4 0v1a1 1 0 01-1 1H7a1 1 0 01-1-1v-3a1 1 0 00-1-1H4a2 2 0 110-4h1a1 1 0 001-1V7a1 1 0 011-1h3a1 1 0 001-1V4z" />
        </svg>
      </div>
      <p>No remediation suggestions</p>
      <p class="hint">Run "Deep Analysis" to generate actionable fixes</p>
    </div>
  {:else}
    <!-- Stats Overview -->
    <section class="section stats-section" aria-label="Remediation statistics">
      <div class="stat-cards" aria-live="polite">
        <div class="stat-card total">
          <span class="stat-count">{stats.total}</span>
          <span class="stat-label">Total Recommendations</span>
        </div>
        <div class="stat-card low">
          <span class="stat-count">{stats.lowEffort}</span>
          <span class="stat-label">Quick Wins</span>
        </div>
        <div class="stat-card medium">
          <span class="stat-count">{stats.mediumEffort}</span>
          <span class="stat-label">Medium Effort</span>
        </div>
        <div class="stat-card high">
          <span class="stat-count">{stats.highEffort}</span>
          <span class="stat-label">High Effort</span>
        </div>
      </div>
    </section>

    {#if deferredPriorities.size > 0}
      <div class="deferred-notice">
        <span>{deferredPriorities.size} deferred</span>
      </div>
    {/if}

    <!-- Filters -->
    <section class="section filters">
      <div class="filter-row">
        <div class="filter-group">
          <label for="filter-effort">Effort:</label>
          <select id="filter-effort" bind:value={filterEffort} class="filter-select">
            <option value="all">All</option>
            <option value="low">Quick Wins</option>
            <option value="medium">Medium</option>
            <option value="high">High Effort</option>
          </select>
        </div>
        <div class="filter-group">
          <label for="filter-category">Category:</label>
          <select id="filter-category" bind:value={selectedCategory} class="filter-select">
            <option value="all">All Categories</option>
            <option value="cleancode">CleanCode</option>
            <option value="quality">Quality</option>
            <option value="security">Security</option>
            <option value="token">Token</option>
            <option value="gap">Gaps</option>
            <option value="drift">Drifts</option>
          </select>
        </div>
      </div>
    </section>

    <!-- Recommendations List -->
    <section class="section">
      <h3>Prioritized Actions ({filteredRecommendations().length})</h3>
      <div class="recommendations-list">
        {#each filteredRecommendations() as rec}
          <div class="recommendation-card" class:priority-high={rec.priority <= 3} class:effort-low={rec.effort === 'low'}>
            <div class="rec-header">
              <span class="rec-priority">#{rec.priority}</span>
              <span class="rec-category">{categoryIcons[rec.category] ?? '📋'} {rec.category}</span>
              <span class="rec-effort" style="color: {effortColors[rec.effort]}">{rec.effort} effort</span>
            </div>
            <p class="rec-action">{rec.action}</p>
            {#if rec.impact}
              <p class="rec-impact">Impact: {rec.impact}</p>
            {/if}
            <div class="rec-actions">
              <button
                class="action-btn apply"
                onclick={() => handleApplyFix(rec)}
                aria-label="Apply fix for recommendation #{rec.priority}"
              >
                Apply Fix
              </button>
              <button
                class="action-btn defer"
                onclick={() => handleDefer(rec)}
                aria-label="Defer recommendation #{rec.priority}"
              >
                Defer
              </button>
            </div>
          </div>
        {:else}
          <p class="empty-hint">No recommendations matching filters</p>
        {/each}
      </div>
    </section>

    <!-- Findings by Category -->
    <section class="section">
      <h3>Findings by Category</h3>
      <div class="category-accordions">
        {#each Object.entries(findingsByCategory()) as [category, findings]}
          <details class="category-accordion">
            <summary>
              <span class="cat-icon">{categoryIcons[category] ?? '📋'}</span>
              <span class="cat-name">{category}</span>
              <span class="cat-count">{findings.length}</span>
            </summary>
            <div class="accordion-content">
              {#each findings.slice(0, 5) as finding}
                <div class="finding-row">
                  <span class="finding-severity">{finding.severity}</span>
                  <span class="finding-message">{finding.message}</span>
                  {#if finding.location}
                    <span class="finding-file">{finding.location.file}</span>
                  {/if}
                </div>
              {/each}
              {#if findings.length > 5}
                <p class="more-count">+{findings.length - 5} more</p>
              {/if}
            </div>
          </details>
        {/each}
      </div>
    </section>
  {/if}
</div>

<style>
  .remediation-panel {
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

  .stats-section {
    background: linear-gradient(135deg, var(--mais-navy) 0%, var(--mais-blue) 100%);
    color: var(--mais-white);
  }

  .stat-cards {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 12px;
  }

  .stat-card {
    text-align: center;
    padding: 8px;
  }

  .stat-count {
    display: block;
    font-size: 2rem;
    font-weight: 700;
  }

  .stat-card.low .stat-count { color: var(--os-success); }
  .stat-card.medium .stat-count { color: var(--os-warning); }
  .stat-card.high .stat-count { color: var(--os-error); }

  .stat-label {
    font-size: 0.75rem;
    text-transform: uppercase;
    opacity: 0.8;
  }

  .filters {
    padding: 12px 16px;
  }

  .filter-row {
    display: flex;
    gap: 16px;
  }

  .filter-group {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .filter-group label {
    font-size: 0.75rem;
    color: var(--mais-text-dim);
  }

  .filter-select {
    padding: 6px 12px;
    border-radius: 6px;
    border: 1px solid var(--mais-border);
    background: var(--mais-bg);
    color: var(--mais-text);
    font-size: 0.875rem;
  }

  .recommendations-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .recommendation-card {
    padding: 16px;
    background: var(--mais-bg);
    border-radius: 8px;
    border-left: 4px solid var(--mais-border);
  }

  .recommendation-card.priority-high {
    border-left-color: var(--mais-accent);
    background: rgba(30, 144, 255, 0.03);
  }

  .recommendation-card.effort-low {
    background: rgba(34, 197, 94, 0.05);
  }

  .rec-header {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 8px;
  }

  .rec-priority {
    font-size: 0.75rem;
    font-weight: 700;
    padding: 4px 8px;
    background: var(--mais-accent);
    color: white;
    border-radius: 4px;
  }

  .rec-category {
    font-size: 0.875rem;
    color: var(--mais-text-dim);
    text-transform: capitalize;
  }

  .rec-effort {
    margin-left: auto;
    font-size: 0.75rem;
    font-weight: 600;
    text-transform: capitalize;
  }

  .rec-action {
    margin: 0;
    font-size: 1rem;
    line-height: 1.5;
  }

  .rec-impact {
    margin: 8px 0 0 0;
    font-size: 0.875rem;
    color: var(--mais-text-dim);
  }

  .rec-actions {
    display: flex;
    gap: 8px;
    margin-top: 12px;
  }

  .action-btn {
    padding: 8px 16px;
    border-radius: 6px;
    font-size: 0.75rem;
    font-weight: 500;
    cursor: pointer;
    border: none;
    transition: all 0.15s;
  }

  .action-btn.apply {
    background: var(--mais-success);
    color: white;
  }

  .action-btn.defer {
    background: var(--mais-border);
    color: var(--mais-text);
  }

  .category-accordions {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .category-accordion {
    background: var(--mais-bg);
    border-radius: 6px;
  }

  .category-accordion summary {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 16px;
    cursor: pointer;
    list-style: none;
  }

  .category-accordion summary::-webkit-details-marker {
    display: none;
  }

  .cat-icon {
    font-size: 1.25rem;
  }

  .cat-name {
    flex: 1;
    font-weight: 500;
    text-transform: capitalize;
  }

  .cat-count {
    font-size: 0.875rem;
    font-weight: 600;
    padding: 4px 10px;
    background: var(--mais-border);
    border-radius: 12px;
  }

  .accordion-content {
    padding: 0 16px 16px;
  }

  .finding-row {
    display: flex;
    gap: 12px;
    padding: 8px 12px;
    margin-top: 8px;
    background: var(--mais-bg-elevated);
    border-radius: 4px;
    font-size: 0.8125rem;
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
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .finding-file {
    color: var(--mais-text-mute);
    font-size: 0.75rem;
  }

  .more-count {
    text-align: center;
    color: var(--mais-text-mute);
    font-size: 0.75rem;
    margin: 8px 0 0 0;
  }

  .empty-hint {
    color: var(--mais-text-mute);
    font-size: 0.875rem;
    text-align: center;
    padding: 16px;
  }

  .deferred-notice {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 16px;
    background: var(--mais-bg-elevated);
    border: 1px solid var(--mais-border);
    border-radius: 6px;
    font-size: 0.8125rem;
    color: var(--mais-text-dim);
  }
</style>
