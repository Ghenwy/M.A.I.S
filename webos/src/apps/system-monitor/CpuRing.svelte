<script lang="ts">
  interface Props {
    cpu: number;
  }

  const { cpu }: Props = $props();

  const size = 140;
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const offset = $derived(circumference - (cpu / 100) * circumference);

  const ringColor = $derived(cpu < 30 ? 'var(--os-info)' : cpu < 70 ? 'var(--os-warning)' : 'var(--os-error)');
</script>

<div class="cpu-ring-container">
  <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} class="cpu-ring-svg">
    <!-- Background ring -->
    <circle
      cx={size / 2}
      cy={size / 2}
      r={radius}
      fill="none"
      stroke="var(--os-border-subtle)"
      stroke-width={strokeWidth}
      stroke-linecap="round"
    />

    <!-- Progress ring -->
    <circle
      cx={size / 2}
      cy={size / 2}
      r={radius}
      fill="none"
      stroke={ringColor}
      stroke-width={strokeWidth}
      stroke-linecap="round"
      stroke-dasharray={circumference}
      stroke-dashoffset={offset}
      class="progress-ring"
    />
  </svg>

  <div class="cpu-text">
    <div class="cpu-value">{cpu}%</div>
    <div class="cpu-label">CPU</div>
  </div>
</div>

<style>
  .cpu-ring-container {
    position: relative;
    width: 140px;
    height: 140px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .cpu-ring-svg {
    position: absolute;
    width: 100%;
    height: 100%;
    transform: rotate(-90deg);
  }

  .progress-ring {
    transition: stroke-dashoffset 0.3s ease, stroke 0.3s ease;
  }

  .cpu-text {
    position: relative;
    z-index: var(--z-dropdown);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
  }

  .cpu-value {
    font-size: 24px;
    font-weight: var(--os-weight-bold);
    color: var(--os-text-primary);
    line-height: 1;
  }

  .cpu-label {
    font-size: var(--os-text-xs);
    color: var(--os-text-muted);
    font-weight: var(--os-weight-medium);
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }

  @media (prefers-reduced-motion: reduce) {
    .cpu-ring-track, .cpu-ring-fill { transition: none; }
  }
</style>
