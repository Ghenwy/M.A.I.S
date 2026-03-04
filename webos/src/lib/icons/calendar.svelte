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
    ariaLabel = 'Calendar icon',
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
<rect x="1" y="5" width="3" height="3" rx="0.8" fill="currentColor" stroke="currentColor" stroke-width="1"/>
<rect x="5" y="1" width="3" height="3" rx="0.8" fill="currentColor" stroke="currentColor" stroke-width="1"/>
<rect x="5" y="5" width="3" height="3" rx="0.8" fill="currentColor"/>
<rect x="5" y="9" width="3" height="3" rx="0.8" fill="currentColor" stroke="currentColor" stroke-width="1"/>
<rect x="9" y="1" width="3" height="3" rx="0.8" fill="currentColor"/>
<rect x="9" y="5" width="3" height="3" rx="0.8" fill="currentColor"/>
<rect x="11" y="6" width="12" height="14" rx="2" stroke="currentColor" stroke-width="2" fill="none"/>
<path d="M11 10h12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
<path d="M14 4v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
<path d="M20 4v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
<rect x="14" y="12" width="6" height="5" rx="1.5" fill="currentColor"/>
</svg>
