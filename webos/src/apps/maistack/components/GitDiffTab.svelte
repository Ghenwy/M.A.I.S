<script lang="ts">
  function getDiffLineClass(line: string): string {
    if (line.startsWith('+') && !line.startsWith('+++')) return 'diff-add';
    if (line.startsWith('-') && !line.startsWith('---')) return 'diff-del';
    if (line.startsWith('@@')) return 'diff-hunk';
    if (line.startsWith('diff ') || line.startsWith('index ')) return 'diff-meta';
    return '';
  }

  interface Props {
    diffOutput: string;
    selectedFile: string | null;
  }

  let { diffOutput, selectedFile }: Props = $props();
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
