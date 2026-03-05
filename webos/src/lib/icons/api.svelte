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
    ariaLabel = 'Api icon',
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
<path d="M12 9h10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
<path d="M12 15h10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
<path d="M12 12h6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
<path d="M20.5 11l1.5 1-1.5 1" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M20.5 17l1.5-1-1.5-1" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
