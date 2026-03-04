<script lang="ts">
  interface Props {
    size?: number | string;
    color?: string;
    ariaLabel?: string;
    class?: string;
  }
  let {
    size = 24,
    color = 'currentColor',
    ariaLabel = 'Plus icon',
    class: className = '',
  }: Props = $props();
</script>

<svg
  width={size}
  height={size}
  viewBox="0 0 24 24"
  role="img"
  aria-label={ariaLabel}
  class={className}
  fill={color}
  xmlns="http://www.w3.org/2000/svg"
>
<rect x="2" y="6" width="3" height="3" rx="0.8" fill="currentColor" stroke="currentColor" stroke-width="1"/>
<rect x="6" y="2" width="3" height="3" rx="0.8" fill="currentColor" stroke="currentColor" stroke-width="1"/>
<rect x="6" y="6" width="3" height="3" rx="0.8" fill="currentColor"/>
<rect x="6" y="10" width="3" height="3" rx="0.8" fill="currentColor" stroke="currentColor" stroke-width="1"/>
<rect x="10" y="2" width="3" height="3" rx="0.8" fill="currentColor"/>
<rect x="10" y="6" width="3" height="3" rx="0.8" fill="currentColor"/>
<path d="M15 12h7" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
<path d="M18.5 8.5v7" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
</svg>
