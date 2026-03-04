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
    ariaLabel = 'Docs icon',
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
<path d="M11 4 h7 l4 4 v12 a2 2 0 0 1 -2 2 H11 a2 2 0 0 1 -2 -2 V6 a2 2 0 0 1 2-2z" stroke="currentColor" stroke-width="2" fill="none"/>
<path d="M18 4 v4 h4" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round"/>
<path d="M12 12 h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
<path d="M12 16 h6" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity="0.85"/>
</svg>
