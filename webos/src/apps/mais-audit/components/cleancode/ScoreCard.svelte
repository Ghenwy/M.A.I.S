<script lang="ts">
  interface Props {
    grade: string;
    score: number;
    profileCount: number;
    enrichedCount: number;
    violationsCount: number;
  }

  let { grade, score, profileCount, enrichedCount, violationsCount }: Props = $props();

  const gradeColor = $derived(() => {
    const g = grade;
    if (g === 'A') return 'var(--os-success)';
    if (g === 'B') return 'var(--mais-lime)';
    if (g === 'C') return 'var(--os-warning)';
    if (g === 'D') return 'var(--mais-orange)';
    return 'var(--os-error)';
  });
</script>

<section class="score-section">
  <div class="score-card" style="--grade-color: {gradeColor()}">
    <div class="score-grade">{grade}</div>
    <div class="score-details">
      <div class="score-number">{score}/100</div>
      <div class="score-label">CleanCode Score</div>
    </div>
  </div>
  <div class="score-stats">
    <div class="stat">
      <span class="stat-value">{profileCount}</span>
      <span class="stat-label">Profiles</span>
    </div>
    <div class="stat">
      <span class="stat-value">{enrichedCount}</span>
      <span class="stat-label">Enriched</span>
    </div>
    <div class="stat">
      <span class="stat-value">{violationsCount}</span>
      <span class="stat-label">Violations</span>
    </div>
  </div>
</section>
