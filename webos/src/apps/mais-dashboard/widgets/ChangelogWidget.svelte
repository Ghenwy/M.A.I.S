<script lang="ts">
  import type { EventBus } from '../../../ipc/types';
  import { onMount, onDestroy } from 'svelte';
  import { fade } from 'svelte/transition';
  import { getMaisRoot } from '../../../services/MaisPathService';
  import { optionalFileReadUrl } from '../../../services/FsReadUrl';
  import { parseChangelog, type ChangelogEntry } from '../domain/changelog/ChangelogParser';

  interface Props { bus: EventBus; }
  const { bus: _bus }: Props = $props();

  let entries = $state<ChangelogEntry[]>([]);
  let loading = $state(true);
  let error = $state<string | null>(null);

  const CHANGELOG_PATH = `${getMaisRoot()}/CHANGELOG.md`;

  const CATEGORY_COLOR: Record<string, string> = {
    Added: 'var(--mais-green)',
    Fixed: 'var(--mais-lime)',
    Changed: 'var(--mais-sky)',
    Removed: 'var(--mais-cyan)',
    Security: 'var(--os-error)',
    Deprecated: 'rgba(255,255,255,.45)',
  };

  const POLL_INTERVAL_MS = 90_000; // graceful degradation fallback
  let pollTimer: ReturnType<typeof setInterval> | null = null;

  async function loadData(): Promise<void> {
    try {
      const res = await fetch(optionalFileReadUrl(CHANGELOG_PATH));
      const json = await res.json() as { ok: boolean; data?: string };
      const raw = json.ok && json.data ? json.data : '';
      entries = parseChangelog(raw);
      error = null;
    } catch {
      error = 'Cannot load changelog';
      entries = [];
    } finally {
      loading = false;
    }
  }

  onMount(async () => {
    await loadData();
    pollTimer = setInterval(() => { void loadData(); }, POLL_INTERVAL_MS);
  });

  onDestroy(() => {
    if (pollTimer !== null) clearInterval(pollTimer);
  });
</script>

<section class="card changelog-card" aria-labelledby="cl-title">
  <header class="card-header">
    <h3 id="cl-title" class="card-title">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" style="flex-shrink:0">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
        <line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>
      </svg>
      Changelog
    </h3>
    <span class="badge badge-green">G-03</span>
  </header>

  <div class="card-body">
    {#if loading}
      <div class="sk-wrap" role="status" aria-label="Loading...">
        {#each [1,2,3,4,5] as _}
          <div class="sk-commit">
            <div class="sk-block" style="height:12px;width:50px"></div>
            <div class="sk-block" style="height:12px;flex:1"></div>
            <div class="sk-block" style="height:12px;width:40px"></div>
          </div>
        {/each}
      </div>
    {:else if error}
      <p class="state-msg state-err">{error}</p>
    {:else if entries.length === 0}
      <p class="state-msg">No entries in CHANGELOG.md</p>
    {:else}
      <ol class="cl-list" aria-label="Latest changelog entries" transition:fade={{ duration: 150 }}>
        {#each entries as entry, i (i)}
          <li class="cl-entry">
            <span class="cl-type" style="color:{CATEGORY_COLOR[entry.category] ?? 'rgba(255,255,255,.4)'}">
              {entry.category}
            </span>
            <span class="cl-msg" title={entry.summary}>{entry.summary}</span>
            <code class="cl-hash">{entry.release}</code>
          </li>
        {/each}
      </ol>
    {/if}
  </div>
</section>

<style>
  .card {
    background: var(--mais-bg-elevated-soft);
    border: 1px solid var(--db-card-border);
    border-radius: var(--mais-radius-md);
    overflow: hidden;
  }
  .card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--mais-space-3) var(--mais-space-4);
    border-bottom: 1px solid var(--db-border-sub);
  }
  .card-title {
    font-family: 'DM Sans', sans-serif;
    font-size: var(--mais-text-sm);
    font-weight: 600;
    color: var(--db-text);
    display: flex;
    align-items: center;
    gap: var(--mais-space-2);
    margin: 0;
  }
  .badge {
    font-size: 10px;
    font-weight: 600;
    padding: 1px 6px;
    border-radius: 100px;
    letter-spacing: 0.03em;
  }
  .badge-green { background: rgba(50, 205, 50, 0.15); color: var(--mais-green); }

  .card-body { padding: var(--mais-space-3) var(--mais-space-4); }

  .state-msg { font-size: var(--mais-text-xs); color: var(--db-text-mute); margin: 0; }
  .state-err { color: var(--os-error); }

  @keyframes sk-shimmer {
    0%   { background-position: -300px 0; }
    100% { background-position: calc(300px + 100%) 0; }
  }
  .sk-block {
    background: linear-gradient(
      90deg,
      var(--db-border-sub) 25%,
      rgba(255,255,255,0.06) 50%,
      var(--db-border-sub) 75%
    );
    background-size: 300px 100%;
    animation: sk-shimmer 1.5s ease-in-out infinite;
    border-radius: 4px;
  }
  .sk-wrap { display: flex; flex-direction: column; gap: var(--mais-space-2); }
  .sk-commit { display: grid; grid-template-columns: 50px 1fr 40px; gap: var(--mais-space-2); align-items: center; }

  .cl-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--mais-space-2);
  }
  .cl-entry {
    display: grid;
    grid-template-columns: auto 1fr auto;
    align-items: center;
    gap: var(--mais-space-2);
    font-size: var(--mais-text-xs);
  }
  .cl-type {
    font-weight: 600;
    font-size: 10px;
    white-space: nowrap;
    flex-shrink: 0;
  }
  .cl-msg {
    color: var(--db-text-dim);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .cl-hash {
    font-family: 'Courier New', monospace;
    font-size: 10px;
    color: var(--db-text-faint);
    flex-shrink: 0;
  }

  @media (prefers-reduced-motion: reduce) {
    .sk-block { animation: none; }
  }
</style>
