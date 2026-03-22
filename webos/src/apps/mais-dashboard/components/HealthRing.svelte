<script lang="ts">
  /**
   * HealthRing.svelte - Health score ring visualization
   * Reusable component for displaying health score with SVG ring
   */
  import type { HealthScore } from '../domain/cleancode/types';
  import {
    calculateRingOffset,
    getHealthColor,
    getHealthLabel,
    getGradeColor,
    RING_SIZE,
    RING_RADIUS,
    RING_STROKE,
    RING_CIRCUMFERENCE
  } from '../domain/cleancode/FindingMapper';

  interface Props {
    health: HealthScore;
  }

  let { health }: Props = $props();
</script>

<div class="health-ring-container">
  <svg width={RING_SIZE} height={RING_SIZE} class="health-ring">
    <circle
      cx={RING_SIZE / 2}
      cy={RING_SIZE / 2}
      r={RING_RADIUS}
      fill="none"
      stroke="var(--db-sunken, rgba(255,255,255,0.1))"
      stroke-width={RING_STROKE}
    />
    <circle
      cx={RING_SIZE / 2}
      cy={RING_SIZE / 2}
      r={RING_RADIUS}
      fill="none"
      stroke={getHealthColor(health.score)}
      stroke-width={RING_STROKE}
      stroke-linecap="round"
      stroke-dasharray={RING_CIRCUMFERENCE}
      stroke-dashoffset={calculateRingOffset(health.score)}
      transform={`rotate(-90 ${RING_SIZE / 2} ${RING_SIZE / 2})`}
    />
  </svg>
  <div class="health-score-text">
    <span class="score-value">{health.score}</span>
    <span class="score-grade" style="color: {getGradeColor(health.grade)}">
      {health.grade}
    </span>
    <span class="score-label">{getHealthLabel(health.score)}</span>
  </div>
</div>
