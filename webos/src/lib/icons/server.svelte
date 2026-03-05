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
    ariaLabel = 'Server icon',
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
<rect x="12" y="6" width="11" height="5" rx="2" stroke="currentColor" stroke-width="2" fill="none"/>
<rect x="12" y="13" width="11" height="5" rx="2" stroke="currentColor" stroke-width="2" fill="none"/>
<circle cx="14.5" cy="8.5" r="1" fill="currentColor"/>
<circle cx="14.5" cy="15.5" r="1" fill="currentColor"/>
<path d="M18 8.5h3" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity="0.85"/>
<path d="M18 15.5h3" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity="0.85"/>
</svg>
