<script lang="ts">
  interface Props {
    data: number[];
    width?: number;
    height?: number;
    color?: string;
    highlightImprovement?: boolean;
  }

  let {
    data = [],
    width = 60,
    height = 20,
    color = 'var(--crt-green-dim)',
    highlightImprovement = false
  }: Props = $props();

  function isSustainedImprovement(vals: number[]): boolean {
    if (vals.length < 3) return false;
    const last3 = vals.slice(-3);
    return last3[0] < last3[1] && last3[1] < last3[2];
  }

  function buildPoints(vals: number[], w: number, h: number): string {
    if (!vals || vals.length < 2) return '';
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const range = max - min || 1;
    return vals
      .map((v, i) => {
        const x = (i / (vals.length - 1)) * w;
        const y = h - ((v - min) / range) * (h - 4) - 2;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }

  let improved = $derived(highlightImprovement && isSustainedImprovement(data));
  let points = $derived(buildPoints(data, width, height));
  let strokeColor = $derived(improved ? 'var(--crt-green-bright)' : color);
</script>

<svg
  {width}
  {height}
  class="sparkline"
  class:improved
  role="img"
  aria-label="Score trend sparkline"
>
  {#if points}
    <polyline
      {points}
      fill="none"
      stroke={strokeColor}
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  {/if}
</svg>

<style>
  .sparkline { overflow: visible; display: block; }
  .sparkline.improved polyline {
    filter: drop-shadow(0 0 3px var(--crt-green-bright));
  }
</style>
