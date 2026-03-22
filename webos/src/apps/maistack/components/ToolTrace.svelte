<script lang="ts">
  // ToolTrace: collapsible display of a single tool invocation (name + input + result).
  // Collapsed by default. Input/result truncated at TRUNCATE_CHARS for readability.

  import type { ToolUse } from '../domain/chat/Message';

  interface Props {
    tool: ToolUse;
  }

  const { tool }: Props = $props();

  const TRUNCATE_CHARS = 200;

  let expanded = $state(false);

  function toggle() {
    expanded = !expanded;
  }

  function formatJson(value: unknown): string {
    try {
      return JSON.stringify(value, null, 2);
    } catch {
      // Circular or unstringifiable value: fall back to toString
      return String(value);
    }
  }

  const inputStr = $derived(formatJson(tool.input));
  const resultStr = $derived(tool.result !== undefined ? formatJson(tool.result) : null);

  const inputPreview = $derived(
    inputStr.length > TRUNCATE_CHARS
      ? inputStr.slice(0, TRUNCATE_CHARS) + '...'
      : inputStr,
  );

  const resultPreview = $derived(
    resultStr !== null && resultStr.length > TRUNCATE_CHARS
      ? resultStr.slice(0, TRUNCATE_CHARS) + '...'
      : resultStr,
  );
</script>

<div class="tool-trace" class:expanded>
  <button
    class="tool-trace-header"
    onclick={toggle}
    aria-expanded={expanded}
    aria-label="Toggle tool trace for {tool.name}"
  >
    <span class="tool-trace-icon" aria-hidden="true">&#9881;</span>
    <span class="tool-trace-label">AI used tool: <strong>{tool.name}</strong></span>
    <span class="tool-trace-chevron" class:tool-trace-chevron--open={expanded} aria-hidden="true">&#9662;</span>
  </button>

  {#if expanded}
    <div class="tool-trace-body">
      <div class="tool-trace-section">
        <div class="tool-trace-section-label">Input</div>
        <pre class="tool-trace-pre">{inputPreview}</pre>
        {#if inputStr.length > TRUNCATE_CHARS}
          <div class="tool-trace-truncated">(truncated — {inputStr.length} chars)</div>
        {/if}
      </div>

      {#if resultStr !== null}
        <div class="tool-trace-section">
          <div class="tool-trace-section-label">Result</div>
          <pre class="tool-trace-pre">{resultPreview}</pre>
          {#if resultStr.length > TRUNCATE_CHARS}
            <div class="tool-trace-truncated">(truncated — {resultStr.length} chars)</div>
          {/if}
        </div>
      {:else}
        <div class="tool-trace-pending">Awaiting result...</div>
      {/if}
    </div>
  {/if}
</div>

<style>
  .tool-trace {
    border: 1px solid var(--ms-border-soft);
    border-radius: 6px;
    overflow: hidden;
    margin: 4px 0;
    font-size: 12px;
  }

  .tool-trace-header {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 10px;
    background: var(--ms-surface-1);
    border: none;
    cursor: pointer;
    width: 100%;
    text-align: left;
    color: var(--ms-text-label);
    font-size: 12px;
    transition: background var(--ms-dur-fast) var(--ms-ease-standard);
  }

  .tool-trace-header:hover {
    background: var(--ms-surface-0);
  }

  .tool-trace-header:focus-visible {
    outline: 2px solid var(--ms-accent-warm);
    outline-offset: -2px;
  }

  .tool-trace-icon {
    font-size: 11px;
    flex-shrink: 0;
  }

  .tool-trace-label {
    flex: 1;
    color: var(--ms-text-label);
  }

  .tool-trace-label strong {
    color: var(--ms-text-body);
    font-weight: 600;
  }

  .tool-trace-chevron {
    display: inline-block;
    font-size: 10px;
    color: var(--ms-text-label);
    transition: transform var(--ms-dur-fast) var(--ms-ease-standard);
  }

  .tool-trace-chevron--open {
    transform: rotate(180deg);
  }

  .tool-trace-body {
    padding: 8px 10px;
    background: var(--ms-surface-0);
    border-top: 1px solid var(--ms-border-soft);
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .tool-trace-section-label {
    font-size: 10px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--ms-text-label);
    margin-bottom: 4px;
  }

  .tool-trace-pre {
    margin: 0;
    padding: 6px 8px;
    background: var(--ms-surface-1);
    border: 1px solid var(--ms-border-soft);
    border-radius: 4px;
    font-family: 'JetBrains Mono', 'Fira Code', monospace;
    font-size: 11px;
    white-space: pre-wrap;
    word-break: break-all;
    overflow-x: auto;
  }

  .tool-trace-truncated {
    font-size: 10px;
    color: var(--ms-text-label);
    font-style: italic;
  }

  .tool-trace-pending {
    font-size: 11px;
    color: var(--ms-warning, var(--os-warning));
    font-style: italic;
  }
</style>
