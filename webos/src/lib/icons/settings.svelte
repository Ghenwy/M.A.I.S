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
    ariaLabel = 'Settings icon',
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
<path d="M16 9.2l1-.6 1 1.8-1 .6c.1.4.1.8 0 1.2l1 .6-1 1.8-1-.6c-.3.3-.6.5-1 .6V18h-2v-1.2c-.4-.1-.7-.3-1-.6l-1 .6-1-1.8 1-.6a3 3 0 0 1 0-1.2l-1-.6 1-1.8 1 .6c.3-.3.6-.5 1-.6V9h2v1.2c.4.1.7.3 1 .6z" fill="currentColor" opacity="0.9"/>
<circle cx="14" cy="13" r="2" fill="currentColor"/>
</svg>
