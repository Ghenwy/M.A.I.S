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
    if (g === 'A') return '#22c55e';
    if (g === 'B') return '#84cc16';
    if (g === 'C') return '#eab308';
    if (g === 'D') return '#f97316';
    return '#ef4444';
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
