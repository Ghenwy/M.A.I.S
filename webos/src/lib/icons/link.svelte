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
    ariaLabel = 'Link icon',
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
<path d="M14 14l-1 1a3 3 0 0 1-4.2 0 3 3 0 0 1 0-4.2l1-1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
<path d="M18 10l1-1a3 3 0 0 1 4.2 0 3 3 0 0 1 0 4.2l-1 1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
<path d="M15 12l3 0" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
</svg>
