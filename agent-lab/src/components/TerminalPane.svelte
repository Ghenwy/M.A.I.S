<script lang="ts">
  import { onMount } from 'svelte';

  let terminalEl: HTMLDivElement;
  let lines: string[] = $state(['[Agent Lab Terminal]', 'Type commands or view eval output here.', '']);

  onMount(() => {
    // Terminal is a display-only log viewer for now
    // Full xterm integration requires @xterm/xterm import
    return () => {};
  });

  export function appendLine(text: string) {
    lines = [...lines, text];
    if (lines.length > 500) lines = lines.slice(-500);
    // Auto-scroll
    if (terminalEl) {
      requestAnimationFrame(() => {
        terminalEl.scrollTop = terminalEl.scrollHeight;
      });
    }
  }
</script>

<div class="panel terminal-pane">
  <div class="panel-header">TERMINAL</div>
  <div class="terminal-content" bind:this={terminalEl}>
    {#each lines as line}
      <div class="terminal-line">{line}</div>
    {/each}
  </div>
</div>

<style>
  .terminal-pane { display: flex; flex-direction: column; height: 100%; }
  .terminal-content { flex: 1; overflow-y: auto; padding: var(--space-sm); background: #000; border-radius: var(--radius-sm); font-size: var(--font-size-sm); line-height: 1.4; }
  .terminal-line { white-space: pre-wrap; word-break: break-all; color: var(--crt-green-bright); }
</style>
