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
    ariaLabel = 'Soul icon',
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
<circle cx="12" cy="12" r="6.5" stroke="currentColor" stroke-width="1.5"/>
<circle cx="12" cy="12" r="2.2" fill="currentColor"/>
<path d="M12 3.5v2.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
<path d="M12 18v2.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
<path d="M3.5 12h2.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
<path d="M18 12h2.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
</svg>
