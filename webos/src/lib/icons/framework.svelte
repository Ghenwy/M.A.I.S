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
    ariaLabel = 'Framework icon',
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
<rect x="10" y="5" width="12" height="14" rx="2" stroke="currentColor" stroke-width="2"/>
<path d="M10 9 H22" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
<rect x="12" y="11" width="3" height="3" rx="1" fill="currentColor"/>
<rect x="16.5" y="11" width="3" height="3" rx="1" fill="currentColor"/>
<rect x="12" y="15" width="7.5" height="3" rx="1.3" fill="currentColor" opacity="0.9"/>
</svg>
