<script lang="ts">
  interface Props {
    cursorLine: number;
    cursorCol: number;
    totalLines: number;
    language: string;
    bracketMatch: { open: number; close: number } | null;
  }

  let { cursorLine, cursorCol, totalLines, language, bracketMatch }: Props = $props();
</script>

<div class="editor-status-bar">
  <span class="status-cursor">Ln {cursorLine}, Col {cursorCol}</span>
  <span class="status-sep">|</span>
  <span class="status-lines">{totalLines} lines</span>
  <span class="status-sep">|</span>
  <span class="status-lang">{language}</span>
  <span class="status-sep">|</span>
  <span class="status-encoding">UTF-8</span>
  {#if bracketMatch}
    <span class="status-sep">|</span>
    <span class="status-bracket">Bracket: {bracketMatch.open}:{bracketMatch.close}</span>
  {/if}
</div>

<style>
  .editor-status-bar {
    display: flex;
    align-items: center;
    gap: var(--os-space-2);
    padding: 2px var(--os-space-3);
    background: var(--os-surface-soft);
    border-top: 1px solid var(--os-border-default);
    font-family: var(--os-font-mono);
    font-size: var(--os-text-xs);
    color: var(--os-text-secondary);
    flex-shrink: 0;
    user-select: none;
  }

  .status-sep {
    opacity: 0.4;
  }

  .status-lang {
    font-weight: var(--os-weight-medium);
    color: var(--os-accent);
  }
</style>
