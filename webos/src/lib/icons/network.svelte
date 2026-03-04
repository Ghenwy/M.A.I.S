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
    ariaLabel = 'Network icon',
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
<circle cx="16" cy="7" r="2.2" fill="currentColor"/>
<circle cx="20" cy="16" r="2.2" fill="currentColor"/>
<circle cx="12" cy="18" r="2.2" fill="currentColor"/>
<path d="M17.6 8.5 L19 13.9" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
<path d="M18.5 16.9 L13.8 18.0" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
<path d="M14.0 16.8 L15.2 9.0" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity="0.85"/>
</svg>
