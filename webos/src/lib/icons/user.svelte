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
    ariaLabel = 'User icon',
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
<circle cx="17" cy="10" r="3" stroke="currentColor" stroke-width="2" fill="none"/>
<path d="M12 20c.8-3.2 3.1-5 5-5s4.2 1.8 5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>
<circle cx="20.5" cy="10" r="1" fill="currentColor"/>
</svg>
