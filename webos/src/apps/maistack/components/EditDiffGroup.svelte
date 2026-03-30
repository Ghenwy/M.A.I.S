<script lang="ts">
  import { cubicOut } from 'svelte/easing';
  import { spring } from 'svelte/motion';
  import { fly } from 'svelte/transition';
  import type { EditDiffPreview } from '../domain/chat/EditDiff';
  import type { ToolStatus } from '../domain/chat/Message';
  import EditDiffPreviewCard from './EditDiffPreview.svelte';

  interface Props {
    diffs: EditDiffPreview[];
  }

  const { diffs }: Props = $props();

  let expanded = $state(false);
  const heightSpring = spring(0, { stiffness: 0.15, damping: 0.7 });
  let bodyContentEl = $state<HTMLDivElement | undefined>(undefined);

  const totalAdded = $derived(diffs.reduce((sum, d) => sum + d.addedLines, 0));
  const totalRemoved = $derived(diffs.reduce((sum, d) => sum + d.removedLines, 0));
  const fileCount = $derived(new Set(diffs.map((d) => d.filePath)).size);

  const groupStatus: ToolStatus = $derived.by(() => {
    if (diffs.some((d) => d.status === 'running')) return 'running';
    if (diffs.some((d) => d.status === 'error')) return 'error';
    return 'done';
  });

  const tone = $derived(
    groupStatus === 'done'
      ? 'done'
      : groupStatus === 'error'
        ? 'error'
        : 'running',
  );

  function toggle(): void {
    expanded = !expanded;
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      toggle();
    }
  }

  $effect(() => {
    if (expanded && bodyContentEl) {
      heightSpring.set(bodyContentEl.scrollHeight);
    } else {
      heightSpring.set(0);
    }
  });
</script>

{#if diffs.length === 1}
  <EditDiffPreviewCard diff={diffs[0]} />
{:else}
  <section
    class="edit-diff-group"
    class:edit-diff-group--expanded={expanded}
    aria-label={`Edit group: ${fileCount} ${fileCount === 1 ? 'file' : 'files'}`}
  >
    <button
      type="button"
      class="edit-diff-group-header"
      class:edit-diff-group-header--running={tone === 'running'}
      class:edit-diff-group-header--done={tone === 'done'}
      class:edit-diff-group-header--error={tone === 'error'}
      onclick={toggle}
      onkeydown={handleKeydown}
      aria-expanded={expanded}
      aria-label="{expanded ? 'Collapse' : 'Expand'} edit group: {fileCount} {fileCount === 1 ? 'file' : 'files'}"
    >
      <span class="edit-diff-group-icon" aria-hidden="true">
        <svg viewBox="0 0 16 16" fill="none" width="12" height="12" stroke="currentColor" stroke-width="1.4">
          <path d="M11.333 2L14 4.667M2 14h2.667l8-8-2.667-2.667z" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </span>

      <span class="edit-diff-group-title">
        Edit {fileCount} {fileCount === 1 ? 'file' : 'files'}
      </span>

      <span class="edit-diff-group-stats">
        +{totalAdded} / -{totalRemoved} lines
      </span>

      <span class="edit-diff-group-status" aria-hidden="true">
        {#if tone === 'running'}
          <span class="edit-diff-group-spin"></span>
        {:else if tone === 'done'}
          <span class="edit-diff-group-check">&#10003;</span>
        {:else}
          <span class="edit-diff-group-error-mark">&#10005;</span>
        {/if}
      </span>

      <span class="edit-diff-group-chevron" class:edit-diff-group-chevron--open={expanded} aria-hidden="true">&#9662;</span>
    </button>

    {#if expanded}
      <div
        class="edit-diff-group-body"
        style="height: {$heightSpring}px; overflow: hidden;"
      >
        <div bind:this={bodyContentEl}>
          {#each diffs as diff, idx (diff.id)}
            <div transition:fly={{ y: 12, duration: 240, delay: Math.min(idx * 60, 360), easing: cubicOut }}>
              <EditDiffPreviewCard {diff} />
            </div>
          {/each}
        </div>
      </div>
    {/if}
  </section>
{/if}

<style>
  .edit-diff-group {
    display: flex;
    flex-direction: column;
    border-radius: 14px;
    border: 1px solid var(--ms-border-soft, rgba(78, 89, 108, 0.13));
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.16), transparent 28%),
      var(--ms-surface-2, rgba(251, 252, 254, 0.98));
    box-shadow: var(--ms-shadow-1);
    overflow: hidden;
    transition:
      border-color var(--ms-dur-base, 240ms) var(--ms-ease-standard, ease),
      box-shadow var(--ms-dur-base, 240ms) var(--ms-ease-standard, ease);
  }

  .edit-diff-group-header {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 14px;
    border: none;
    background: transparent;
    color: var(--ms-text-label, #5c5966);
    font-family: inherit;
    font-size: 11px;
    font-weight: 700;
    cursor: pointer;
    transition:
      background var(--ms-dur-fast, 140ms) var(--ms-ease-standard, ease),
      color var(--ms-dur-fast, 140ms) var(--ms-ease-standard, ease);
  }

  .edit-diff-group-header:hover {
    background: rgba(255, 255, 255, 0.38);
  }

  .edit-diff-group-header:focus-visible {
    outline: 2px solid var(--ms-accent-warm, #f26522);
    outline-offset: -2px;
  }

  .edit-diff-group-header--running {
    color: var(--ms-accent-warm-deep, #c0440c);
  }

  .edit-diff-group-header--done {
    color: var(--ms-success, #16924f);
  }

  .edit-diff-group-header--error {
    color: var(--ms-danger, #d93636);
  }

  .edit-diff-group-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 22px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.34);
    border: 1px solid rgba(255, 255, 255, 0.18);
    flex-shrink: 0;
  }

  .edit-diff-group-title {
    font-size: 12px;
    font-weight: 700;
    letter-spacing: var(--ms-tracking-tight, -0.02em);
    color: var(--ms-text-title, #16151b);
    white-space: nowrap;
  }

  .edit-diff-group-stats {
    font-family: var(--ms-font-mono, ui-monospace, monospace);
    font-size: 11px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    color: var(--ms-text-meta, #6e6979);
    white-space: nowrap;
  }

  .edit-diff-group-status {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    margin-left: auto;
    flex-shrink: 0;
  }

  .edit-diff-group-spin {
    display: inline-block;
    width: 10px;
    height: 10px;
    border: 1.5px solid rgba(242, 101, 34, 0.22);
    border-top-color: var(--ms-accent-warm, #f26522);
    border-radius: 50%;
    animation: ms-rotate 0.78s linear infinite;
  }

  .edit-diff-group-check {
    font-size: 11px;
    line-height: 1;
    color: var(--ms-success, #16924f);
  }

  .edit-diff-group-error-mark {
    font-size: 11px;
    line-height: 1;
    color: var(--ms-danger, #d93636);
  }

  .edit-diff-group-chevron {
    display: inline-block;
    flex-shrink: 0;
    font-size: 10px;
    color: var(--ms-text-meta, #6e6979);
    transition: transform var(--ms-dur-fast, 140ms) var(--ms-ease-standard, ease);
  }

  .edit-diff-group-chevron--open {
    transform: rotate(180deg);
  }

  .edit-diff-group-body {
    overflow: hidden;
  }

  .edit-diff-group-body > div {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 4px 10px 10px;
  }

  @media (prefers-reduced-motion: reduce) {
    .edit-diff-group-spin {
      animation: none;
    }
  }
</style>
