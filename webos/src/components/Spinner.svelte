<script lang="ts">
  interface Props {
    size?: 16 | 24 | 32;
    label?: string;
  }

  let { size = 24, label = 'Loading...' }: Props = $props();

  const thickness = $derived(size <= 16 ? 2 : size <= 24 ? 2.5 : 3);
</script>

<span
  class="spinner"
  role="status"
  aria-label={label}
  style="--sz: {size}px; --th: {thickness}px;"
>
  <span class="spinner-ring" aria-hidden="true"></span>
  <span class="sr-only">{label}</span>
</span>

<style>
  .spinner {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: var(--sz);
    height: var(--sz);
    flex-shrink: 0;
  }

  .spinner-ring {
    display: block;
    width: var(--sz);
    height: var(--sz);
    border-radius: 50%;
    border: var(--th) solid var(--os-accent-subtle);
    border-top-color: var(--os-accent);
    animation: os-spinner-rotate var(--os-dur-spinner) linear infinite;
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border-width: 0;
  }
</style>
