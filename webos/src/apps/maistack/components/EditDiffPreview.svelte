<script lang="ts">
  import type { EditDiffPreview } from '../domain/chat/EditDiff';

  interface Props {
    diff: EditDiffPreview;
  }

  const { diff }: Props = $props();

  let expanded = $state(false);

  const tone = $derived(
    diff.status === 'done'
      ? 'done'
      : diff.status === 'error' || diff.status === 'cancelled'
        ? 'error'
        : 'running',
  );

  const expandCopy = $derived(expanded ? 'Click to collapse' : 'Click to expand');

  function toggle(): void {
    expanded = !expanded;
  }

  function handlePreviewKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Enter' && event.key !== ' ') {
      return;
    }

    event.preventDefault();
    toggle();
  }
</script>

<section
  class="edit-diff"
  class:edit-diff--expanded={expanded}
  class:edit-diff--running={tone === 'running'}
  class:edit-diff--done={tone === 'done'}
  class:edit-diff--error={tone === 'error'}
  aria-label={`Diff preview for ${diff.fileName}`}
>
  <div class="edit-diff-head">
    <div class="edit-diff-copy">
      <div class="edit-diff-kicker">{diff.title}</div>
      <div class="edit-diff-summary">{diff.summary}</div>
      <div class="edit-diff-path">{diff.filePath}</div>
    </div>

    <button
      type="button"
      class="edit-diff-toggle-btn"
      onclick={toggle}
      aria-expanded={expanded}
      aria-label={`${expandCopy}: ${diff.title}`}
    >
      {expandCopy}
    </button>
  </div>

  <div class="edit-diff-frame">
    <div class="edit-diff-columns" aria-hidden="true">
      <span>Before</span>
      <span>After</span>
    </div>

    <div
      class="edit-diff-preview"
      class:edit-diff-preview--expanded={expanded}
      role="button"
      tabindex="0"
      aria-expanded={expanded}
      aria-label={`${expandCopy}: ${diff.title}`}
      onclick={toggle}
      onkeydown={handlePreviewKeydown}
    >
      <div class="edit-diff-grid">
        {#each diff.rows as row, index (`${diff.id}:${index}`)}
          <div
            class="edit-diff-cell edit-diff-cell--left"
            class:edit-diff-cell--context={row.leftKind === 'context'}
            class:edit-diff-cell--removed={row.leftKind === 'removed'}
            class:edit-diff-cell--empty={row.leftKind === 'empty'}
          >
            <span class="edit-diff-line-number">{row.leftNumber ?? ''}</span>
            <code>{row.leftText || ' '}</code>
          </div>

          <div
            class="edit-diff-cell edit-diff-cell--right"
            class:edit-diff-cell--context={row.rightKind === 'context'}
            class:edit-diff-cell--added={row.rightKind === 'added'}
            class:edit-diff-cell--empty={row.rightKind === 'empty'}
          >
            <span class="edit-diff-line-number">{row.rightNumber ?? ''}</span>
            <code>{row.rightText || ' '}</code>
          </div>
        {/each}
      </div>

      {#if !expanded}
        <div class="edit-diff-fade" aria-hidden="true"></div>
      {/if}

      <div class="edit-diff-corner">
        {expandCopy}
      </div>
    </div>
  </div>

  {#if diff.truncated}
    <div class="edit-diff-note">
      Preview truncated for performance.
    </div>
  {/if}
</section>

<style>
  .edit-diff {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 12px;
    border-radius: 18px;
    border: 1px solid var(--ms-border-soft, rgba(90, 72, 58, 0.14));
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.2), transparent 32%),
      var(--ms-surface-2, rgba(255, 255, 255, 0.92));
    box-shadow: var(--ms-shadow-1);
    transition:
      border-color var(--ms-dur-base, 240ms) var(--ms-ease-standard, ease),
      box-shadow var(--ms-dur-base, 240ms) var(--ms-ease-standard, ease),
      background var(--ms-dur-base, 240ms) var(--ms-ease-standard, ease);
  }

  .edit-diff--running {
    border-color: rgba(242, 101, 34, 0.24);
  }

  .edit-diff--done {
    border-color: rgba(22, 146, 79, 0.22);
  }

  .edit-diff--error {
    border-color: rgba(217, 54, 54, 0.22);
  }

  .edit-diff-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
  }

  .edit-diff-copy {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }

  .edit-diff-kicker {
    color: var(--ms-text-title, #16151b);
    font-size: 13px;
    font-weight: 700;
    letter-spacing: var(--ms-tracking-tight, -0.02em);
  }

  .edit-diff-summary {
    color: var(--ms-text-label, #5c5966);
    font-size: 11px;
    font-weight: 600;
    text-transform: none;
  }

  .edit-diff-path {
    color: var(--ms-text-meta, #8c8896);
    font-family: var(--ms-font-mono, ui-monospace, monospace);
    font-size: 11px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 100%;
  }

  .edit-diff-toggle-btn {
    flex-shrink: 0;
    padding: 6px 10px;
    border-radius: 999px;
    border: 1px solid var(--ms-border-soft, rgba(90, 72, 58, 0.14));
    background: rgba(255, 255, 255, 0.5);
    color: var(--ms-text-label, #5c5966);
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
    transition:
      background var(--ms-dur-fast, 140ms) var(--ms-ease-standard, ease),
      color var(--ms-dur-fast, 140ms) var(--ms-ease-standard, ease),
      border-color var(--ms-dur-fast, 140ms) var(--ms-ease-standard, ease);
  }

  .edit-diff-toggle-btn:hover {
    background: rgba(255, 255, 255, 0.78);
    color: var(--ms-text-title, #16151b);
  }

  .edit-diff-toggle-btn:focus-visible {
    outline: 2px solid var(--ms-accent-warm, #f26522);
    outline-offset: 2px;
  }

  .edit-diff-frame {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .edit-diff-columns {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 1px;
    padding: 0 1px;
  }

  .edit-diff-columns span {
    color: var(--ms-text-meta, #8c8896);
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .edit-diff-preview {
    position: relative;
    overflow: hidden;
    max-height: 180px;
    border-radius: 14px;
    border: 1px solid rgba(255, 255, 255, 0.08);
    background: var(--ms-code-bg, #11151f);
    cursor: pointer;
    transition:
      max-height var(--ms-dur-slow, 380ms) var(--ms-ease-emphasized, cubic-bezier(0.2, 0.8, 0.2, 1)),
      box-shadow var(--ms-dur-base, 240ms) var(--ms-ease-standard, ease);
  }

  .edit-diff-preview:hover {
    box-shadow: inset 0 0 0 1px rgba(242, 101, 34, 0.16);
  }

  .edit-diff-preview:focus-visible {
    outline: 2px solid var(--ms-accent-warm, #f26522);
    outline-offset: 3px;
  }

  .edit-diff-preview--expanded {
    max-height: min(72vh, 860px);
    overflow: auto;
  }

  .edit-diff-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 1px;
    background: rgba(255, 255, 255, 0.06);
  }

  .edit-diff-cell {
    display: grid;
    grid-template-columns: 42px minmax(0, 1fr);
    gap: 10px;
    align-items: start;
    min-height: 24px;
    padding: 0 12px;
    color: rgba(241, 244, 248, 0.92);
    font-family: var(--ms-font-mono, ui-monospace, monospace);
    font-size: 12px;
    line-height: 1.55;
    text-align: left;
    background: rgba(13, 18, 28, 0.92);
  }

  .edit-diff-cell code {
    display: block;
    padding: 4px 0;
    background: none;
    border: none;
    color: inherit;
    white-space: pre;
    overflow-x: auto;
  }

  .edit-diff-line-number {
    display: inline-flex;
    justify-content: flex-end;
    padding: 4px 0;
    color: rgba(179, 188, 201, 0.48);
    font-variant-numeric: tabular-nums;
    user-select: none;
  }

  .edit-diff-cell--context {
    background: rgba(16, 21, 31, 0.92);
    color: rgba(230, 236, 243, 0.9);
  }

  .edit-diff-cell--removed {
    background: rgba(109, 28, 28, 0.9);
    color: #ffd6d6;
  }

  .edit-diff-cell--added {
    background: rgba(34, 92, 46, 0.88);
    color: #dbffe2;
  }

  .edit-diff-cell--empty {
    background: rgba(16, 21, 31, 0.78);
    color: rgba(179, 188, 201, 0.4);
  }

  .edit-diff-fade {
    position: sticky;
    inset-inline: 0;
    bottom: 0;
    height: 62px;
    pointer-events: none;
    background: linear-gradient(180deg, rgba(17, 21, 31, 0), rgba(17, 21, 31, 0.92) 74%);
  }

  .edit-diff-corner {
    position: absolute;
    right: 12px;
    bottom: 10px;
    padding: 5px 8px;
    border-radius: 999px;
    background: rgba(17, 21, 31, 0.88);
    color: rgba(238, 242, 247, 0.78);
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.02em;
    backdrop-filter: blur(8px);
  }

  .edit-diff-note {
    color: var(--ms-text-meta, #8c8896);
    font-size: 11px;
  }

  @media (max-width: 760px) {
    .edit-diff-head {
      flex-direction: column;
      align-items: stretch;
    }

    .edit-diff-columns,
    .edit-diff-grid {
      grid-template-columns: minmax(0, 1fr);
    }

    .edit-diff-columns span:last-child {
      display: none;
    }
  }
</style>
