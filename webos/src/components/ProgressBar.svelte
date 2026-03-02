<script lang="ts">
  interface Props {
    value?: number;
    indeterminate?: boolean;
    size?: 3 | 6;
    label?: string;
  }

  let { value = 0, indeterminate = false, size = 6, label = 'Progress' }: Props = $props();

  const clamped = $derived(Math.min(100, Math.max(0, value)));
</script>

<div
  class="progress-bar"
  class:indeterminate
  role="progressbar"
  aria-label={label}
  aria-valuenow={indeterminate ? undefined : clamped}
  aria-valuemin={0}
  aria-valuemax={100}
  style="--h: {size}px;"
>
  <div
    class="progress-fill"
    style={indeterminate ? '' : `width: ${clamped}%`}
  ></div>
</div>

<style>
  .progress-bar {
    width: 100%;
    height: var(--h);
    background: var(--os-accent-subtle);
    border-radius: var(--os-radius-full);
    overflow: hidden;
    position: relative;
  }

  .progress-fill {
    height: 100%;
    background: var(--os-accent);
    border-radius: var(--os-radius-full);
    transition: width var(--os-dur-normal) var(--os-ease-default);
  }

  .indeterminate .progress-fill {
    width: 40%;
    position: absolute;
    background: linear-gradient(
      90deg,
      transparent 0%,
      var(--os-accent) 30%,
      var(--os-accent) 70%,
      transparent 100%
    );
    background-size: 200% 100%;
    animation: os-progress-shimmer var(--os-dur-progress-shimmer) linear infinite;
  }
</style>
