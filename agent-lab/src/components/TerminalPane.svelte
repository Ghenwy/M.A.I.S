<script lang="ts">
  import { onMount } from 'svelte';

  let terminalEl: HTMLDivElement;
  let lines: string[] = $state(['[Agent Lab Terminal]', 'Type commands or view eval output here.', '']);

  onMount(() => {
    // Log viewer only -- PTY/xterm.js integration deferred (AP-RSI-PTY-001)
    // @xterm/xterm and @xterm/addon-fit removed from package.json (M-003 fix)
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

<div class="panel terminal-pane" data-testid="terminal-pane">
  <div class="panel-header">TERMINAL</div>
  <div class="terminal-content" data-testid="terminal-content" bind:this={terminalEl}>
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
