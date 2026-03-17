<script lang="ts">
  interface Props {
    diffOutput: string;
    selectedFile: string | null;
  }
  const { diffOutput, selectedFile }: Props = $props();

  function getDiffLineClass(line: string): string {
    if (line.startsWith('+') && !line.startsWith('+++')) return 'diff-add';
    if (line.startsWith('-') && !line.startsWith('---')) return 'diff-del';
    if (line.startsWith('@@')) return 'diff-hunk';
    if (line.startsWith('diff ') || line.startsWith('index ')) return 'diff-meta';
    return '';
  }
</script>

<div class="git-diff-panel">
  {#if diffOutput}
    <div class="git-diff-header">
      {#if selectedFile}
        <span class="git-diff-file">{selectedFile}</span>
      {:else}
        <span class="git-diff-file">All changes</span>
      {/if}
    </div>
    <div class="git-diff-content" role="region" aria-label="Diff output">
      {#each diffOutput.split('\n') as line, i (i)}
        <div class="git-diff-line {getDiffLineClass(line)}">{line || ' '}</div>
      {/each}
    </div>
  {:else}
    <div class="git-empty">No diff. Select a file from Status tab.</div>
  {/if}
</div>

<style>
  .git-diff-panel {
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  .git-diff-header {
    padding: 6px 10px;
    background: var(--ms-glass-sidebar, rgba(244,244,245,0.82));
    border-bottom: 1px solid var(--ms-glass-border, rgba(255,255,255,0.6));
    flex-shrink: 0;
  }

  .git-diff-file {
    font-family: var(--ms-font-mono);
    font-size: 11px;
    color: var(--ms-text-secondary);
  }

  .git-diff-content {
    flex: 1;
    overflow: auto;
    padding: 4px 0;
    font-family: var(--ms-font-mono);
    font-size: 11px;
    line-height: 1.5;
    background: rgba(244,244,245,0.70);
    backdrop-filter: blur(4px);
    -webkit-backdrop-filter: blur(4px);
  }

  .git-diff-line {
    padding: 0 10px;
    white-space: pre;
    min-height: 16px;
  }

  .diff-add {
    background: rgba(34, 197, 94, 0.08);
    color: #166534;
    border-left: 2px solid #22c55e;
  }

  .diff-del {
    background: rgba(239, 68, 68, 0.08);
    color: #991b1b;
    border-left: 2px solid #ef4444;
  }

  .diff-hunk {
    background: rgba(99, 102, 241, 0.08);
    color: #4338ca;
    border-left: 2px solid #6366f1;
  }

  .diff-meta { color: var(--ms-text-secondary); }
  .git-empty { padding: 20px 12px; text-align: center; color: var(--ms-text-secondary); font-size: 12px; }
</style>
