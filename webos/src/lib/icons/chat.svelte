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
    ariaLabel = 'Chat icon',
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
<path d="M12 8h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-5l-3 2v-2h-2a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2z" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round"/>
<circle cx="15" cy="13" r="1" fill="currentColor"/>
<circle cx="18" cy="13" r="1" fill="currentColor"/>
<circle cx="21" cy="13" r="1" fill="currentColor"/>
</svg>
