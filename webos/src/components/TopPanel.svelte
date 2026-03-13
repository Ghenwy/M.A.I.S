<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import { onMount, onDestroy } from 'svelte';

  interface Props {
    theme?: 'light' | 'dark';
  }

  let { theme = 'light' }: Props = $props();

  const dispatch = createEventDispatcher<{
    themeToggle: { mode: 'light' | 'dark' };
  }>();

  let clockStr = $state('');
  let timer: ReturnType<typeof setInterval> | null = null;

  function updateClock() {
    const now = new Date();
    const h = now.getHours().toString().padStart(2, '0');
    const m = now.getMinutes().toString().padStart(2, '0');
    const s = now.getSeconds().toString().padStart(2, '0');
    clockStr = `${h}:${m}:${s}`;
  }

  function toggleTheme() {
    const next = theme === 'light' ? 'dark' : 'light';
    theme = next;
    dispatch('themeToggle', { mode: next });
    document.documentElement.classList.toggle('dark', next === 'dark');
    document.documentElement.setAttribute('data-theme', next);
  }

  onMount(() => {
    updateClock();
    timer = setInterval(updateClock, 1000);
  });

  onDestroy(() => {
    if (timer !== null) clearInterval(timer);
  });
</script>

<header class="top-panel os-glass-panel">
  <div class="panel-left">
    <span class="app-menu-label">MAIS WebOS</span>
  </div>

  <div class="panel-center">
    <time class="clock" aria-live="off">{clockStr}</time>
  </div>

  <div class="panel-right">
    <button
      class="theme-toggle"
      aria-label="Toggle theme"
      onclick={toggleTheme}
    >
      {theme === 'light' ? 'Dark' : 'Light'}
    </button>
  </div>
</header>

<style>
  .top-panel {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    height: var(--os-height-top-panel);
    z-index: var(--z-fixed);
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 var(--os-space-3);
    font-family: var(--os-font-ui);
    font-size: var(--os-text-sm);
    color: var(--os-text-primary);
    user-select: none;
  }

  .panel-left {
    display: flex;
    align-items: center;
    gap: var(--os-space-2);
    min-width: 120px;
  }

  .app-menu-label {
    font-weight: var(--os-weight-semibold);
    letter-spacing: var(--os-tracking-wide);
    color: var(--os-text-primary);
    cursor: default;
  }

  .panel-center {
    position: absolute;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
  }

  .clock {
    font-weight: var(--os-weight-medium);
    font-size: var(--os-text-sm);
    color: var(--os-text-primary);
    letter-spacing: var(--os-tracking-normal);
    font-variant-numeric: tabular-nums;
  }

  .panel-right {
    display: flex;
    align-items: center;
    gap: var(--os-space-2);
    min-width: 120px;
    justify-content: flex-end;
  }

  .theme-toggle {
    background: var(--os-accent-subtle);
    border: 1px solid var(--os-border-default);
    border-radius: var(--os-radius-sm);
    color: var(--os-text-primary);
    font-family: var(--os-font-ui);
    font-size: var(--os-text-xs);
    padding: 2px var(--os-space-2);
    cursor: pointer;
    transition: background var(--os-dur-fast) var(--os-ease-default);
  }

  .theme-toggle:hover {
    background: var(--os-accent-subtle);
    border-color: var(--os-accent);
  }

  .theme-toggle:focus-visible {
    outline: 2px solid var(--os-border-focus);
    outline-offset: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    .theme-toggle { transition: none; }
  }
</style>
