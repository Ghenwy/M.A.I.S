<script lang="ts">
  interface DoraData {
    deploymentFrequency: number;
    leadTime: number;
    changeFailureRate: number;
    mttr: number;
    grade: string;
  }
  interface Props { data: DoraData | null; loading?: boolean; }
  const { data, loading = false }: Props = $props();

  type GradeLevel = 'Elite' | 'High' | 'Medium' | 'Low';

  function gradeColor(grade: string): string {
    const map: Record<GradeLevel, string> = {
      Elite: 'var(--mais-green)',
      High: 'var(--mais-cyan)',
      Medium: 'var(--os-warning)',
      Low: 'var(--os-error)',
    };
    return map[grade as GradeLevel] ?? 'var(--db-text-mute)';
  }

  function gradeBackground(grade: string): string {
    const map: Record<GradeLevel, string> = {
      Elite: 'var(--os-success-subtle)',
      High: 'var(--os-cyan-subtle)',
      Medium: 'var(--os-warning-subtle)',
      Low: 'var(--os-error-subtle)',
    };
    return map[grade as GradeLevel] ?? 'rgba(255,255,255,0.06)';
  }

  function deployGrade(freq: number): GradeLevel {
    // Elite >= 1/day = 30/month, High >= 1/week = 4/month
    if (freq >= 30) return 'Elite';
    if (freq >= 4) return 'High';
    if (freq >= 1) return 'Medium';
    return 'Low';
  }

  function leadTimeGrade(days: number): GradeLevel {
    if (days < 1) return 'Elite';
    if (days < 7) return 'High';
    if (days < 30) return 'Medium';
    return 'Low';
  }

  function cfrGrade(pct: number): GradeLevel {
    if (pct < 5) return 'Elite';
    if (pct < 10) return 'High';
    if (pct < 15) return 'Medium';
    return 'Low';
  }

  function mttrGrade(days: number): GradeLevel {
    // Elite < 1 hour = <0.042 days
    if (days < 0.042) return 'Elite';
    if (days < 1) return 'High';
    if (days < 7) return 'Medium';
    return 'Low';
  }
</script>

<section class="dora-card" aria-labelledby="dora-title">
  <header class="card-header">
    <h3 id="dora-title" class="card-title">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M12 2L2 7l10 5 10-5-10-5z"/>
        <path d="M2 17l10 5 10-5"/>
        <path d="M2 12l10 5 10-5"/>
      </svg>
      DORA Metrics
    </h3>
    {#if data}
      <span
        class="grade-badge"
        style="color: {gradeColor(data.grade)}; background: {gradeBackground(data.grade)};"
        aria-label="Overall grade: {data.grade}"
      >
        {data.grade}
      </span>
    {/if}
  </header>

  <div class="card-body">
    {#if loading}
      <!-- Skeleton cards 2x2 -->
      <div class="metrics-grid" aria-busy="true" aria-label="Loading DORA metrics">
        {#each [0,1,2,3] as _}
          <div class="metric-card metric-skeleton">
            <div class="sk-line sk-title"></div>
            <div class="sk-line sk-value"></div>
            <div class="sk-line sk-badge"></div>
          </div>
        {/each}
      </div>

    {:else if !data}
      <div class="empty-state" role="status">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true" class="empty-icon">
          <circle cx="12" cy="12" r="10"/>
          <line x1="12" y1="8" x2="12" y2="12"/>
          <line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
        <p class="empty-title">No DORA data</p>
        <p class="empty-sub">Token not configured or no releases found</p>
      </div>

    {:else}
      <div class="metrics-grid">
        <!-- Deployment Frequency -->
        <article class="metric-card" aria-label="Deployment Frequency">
          <p class="metric-title">Deployment Frequency</p>
          <p class="metric-value">{data.deploymentFrequency} <span class="metric-unit">deploys/30d</span></p>
          <div class="metric-footer">
            <span
              class="metric-grade"
              style="color: {gradeColor(deployGrade(data.deploymentFrequency))}; background: {gradeBackground(deployGrade(data.deploymentFrequency))};"
            >{deployGrade(data.deploymentFrequency)}</span>
            <span class="metric-target">Elite: &ge;1/day</span>
          </div>
        </article>

        <!-- Lead Time -->
        <article class="metric-card" aria-label="Lead Time for Changes">
          <p class="metric-title">Lead Time</p>
          <p class="metric-value">{data.leadTime.toFixed(1)} <span class="metric-unit">days</span></p>
          <div class="metric-footer">
            <span
              class="metric-grade"
              style="color: {gradeColor(leadTimeGrade(data.leadTime))}; background: {gradeBackground(leadTimeGrade(data.leadTime))};"
            >{leadTimeGrade(data.leadTime)}</span>
            <span class="metric-target">Elite: &lt;1 day</span>
          </div>
        </article>

        <!-- Change Failure Rate -->
        <article class="metric-card" aria-label="Change Failure Rate">
          <p class="metric-title">Change Failure Rate</p>
          <p class="metric-value">{data.changeFailureRate.toFixed(1)}<span class="metric-unit">%</span></p>
          <div class="metric-footer">
            <span
              class="metric-grade"
              style="color: {gradeColor(cfrGrade(data.changeFailureRate))}; background: {gradeBackground(cfrGrade(data.changeFailureRate))};"
            >{cfrGrade(data.changeFailureRate)}</span>
            <span class="metric-target">Elite: &lt;5%</span>
          </div>
        </article>

        <!-- MTTR -->
        <article class="metric-card" aria-label="Mean Time to Recovery">
          <p class="metric-title">MTTR</p>
          <p class="metric-value">{data.mttr.toFixed(1)} <span class="metric-unit">days</span></p>
          <div class="metric-footer">
            <span
              class="metric-grade"
              style="color: {gradeColor(mttrGrade(data.mttr))}; background: {gradeBackground(mttrGrade(data.mttr))};"
            >{mttrGrade(data.mttr)}</span>
            <span class="metric-target">Elite: &lt;1h</span>
          </div>
        </article>
      </div>

      <!-- Overall grade footer -->
      <footer class="dora-footer" aria-label="Overall DORA grade">
        <span class="footer-label">Overall Grade</span>
        <span
          class="grade-badge grade-badge-lg"
          style="color: {gradeColor(data.grade)}; background: {gradeBackground(data.grade)};"
        >{data.grade}</span>
      </footer>
    {/if}
  </div>
</section>

<style>
  .dora-card {
    background: var(--mais-bg-elevated-soft);
    border: 1px solid var(--db-card-border);
    border-radius: var(--mais-radius-md);
    overflow: hidden;
    flex: 1;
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

  .grade-badge {
    font-family: 'DM Sans', sans-serif;
    font-size: 10px;
    font-weight: 700;
    padding: 2px 8px;
    border-radius: 100px;
    letter-spacing: 0.04em;
  }

  .grade-badge-lg {
    font-size: 0.875rem;
    padding: 4px 12px;
  }

  .card-body {
    padding: var(--mais-space-3) var(--mais-space-4);
    display: flex;
    flex-direction: column;
    gap: var(--mais-space-3);
  }

  /* 2x2 grid */
  .metrics-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--mais-space-3);
  }

  .metric-card {
    background: var(--db-sunken, rgba(0, 0, 0, 0.18));
    border: 1px solid var(--db-border-sub);
    border-radius: var(--mais-radius-sm);
    padding: var(--mais-space-3);
    display: flex;
    flex-direction: column;
    gap: var(--mais-space-1);
  }

  .metric-title {
    font-family: 'DM Sans', sans-serif;
    font-size: 10px;
    font-weight: 500;
    color: var(--db-text-mute);
    margin: 0;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .metric-value {
    font-family: 'DM Sans', sans-serif;
    font-size: var(--mais-text-lg);
    font-weight: 700;
    color: var(--db-text);
    margin: 0;
    line-height: 1.2;
  }

  .metric-unit {
    font-size: var(--mais-text-xs);
    font-weight: 400;
    color: var(--db-text-dim);
  }

  .metric-footer {
    display: flex;
    align-items: center;
    gap: var(--mais-space-2);
    margin-top: var(--mais-space-1);
  }

  .metric-grade {
    font-family: 'DM Sans', sans-serif;
    font-size: 9px;
    font-weight: 700;
    padding: 1px 6px;
    border-radius: 100px;
    letter-spacing: 0.03em;
  }

  .metric-target {
    font-family: 'DM Sans', sans-serif;
    font-size: 9px;
    color: var(--db-text-faint);
  }

  /* Skeleton */
  .metric-skeleton {
    gap: var(--mais-space-2);
  }

  .sk-line {
    border-radius: 4px;
    background: linear-gradient(90deg, var(--db-hover) 25%, rgba(255,255,255,.05) 50%, var(--db-hover) 75%);
    background-size: 200% 100%;
    animation: shimmer 1.4s infinite;
  }

  .sk-title { height: 9px; width: 65%; }
  .sk-value { height: 20px; width: 50%; }
  .sk-badge { height: 9px; width: 35%; }

  @keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }

  /* Empty state */
  .empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--mais-space-2);
    padding: var(--mais-space-6) 0;
    text-align: center;
  }

  .empty-icon { color: var(--db-text-faint); }

  .empty-title {
    font-family: 'DM Sans', sans-serif;
    font-size: var(--mais-text-sm);
    font-weight: 600;
    color: var(--db-text-dim);
    margin: 0;
  }

  .empty-sub {
    font-family: 'DM Sans', sans-serif;
    font-size: var(--mais-text-xs);
    color: var(--db-text-faint);
    margin: 0;
  }

  /* Footer */
  .dora-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-top: var(--mais-space-2);
    border-top: 1px solid var(--db-border-sub);
  }

  .footer-label {
    font-family: 'DM Sans', sans-serif;
    font-size: var(--mais-text-xs);
    font-weight: 500;
    color: var(--db-text-mute);
  }

  @media (prefers-reduced-motion: reduce) {
    .sk-line { animation: none; }
  }
</style>
