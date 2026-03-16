<script lang="ts">
  import type { ToolUse } from '../domain/chat/Message';

  interface Props {
    tools: ToolUse[];
  }
  const { tools }: Props = $props();

  const doneCount = $derived(tools.filter((t) => t.result !== undefined).length);
  const allDone = $derived(doneCount === tools.length && tools.length > 0);

  function getAgentName(input: unknown): string {
    if (input && typeof input === 'object') {
      const inp = input as Record<string, unknown>;
      return String(inp['subagent_type'] ?? inp['name'] ?? 'agent');
    }
    return 'agent';
  }

  function getDescription(input: unknown): string {
    if (input && typeof input === 'object') {
      const inp = input as Record<string, unknown>;
      const raw = String(inp['description'] ?? inp['prompt'] ?? '');
      return raw.length > 70 ? raw.slice(0, 70) + '...' : raw;
    }
    return '';
  }
</script>

<div class="dispatch" role="region" aria-label="Agentes en ejecucion">
  <div class="dispatch-header">
    <svg viewBox="0 0 12 12" fill="none" width="11" height="11" aria-hidden="true" class="dispatch-icon">
      <!-- Central coordinator node -->
      <circle cx="6" cy="6" r="1.8" fill="currentColor"/>
      <!-- 3 satellite agent nodes -->
      <circle cx="6" cy="1.4" r="1.1" fill="currentColor" opacity="0.85"/>
      <circle cx="1.3" cy="9.1" r="1.1" fill="currentColor" opacity="0.85"/>
      <circle cx="10.7" cy="9.1" r="1.1" fill="currentColor" opacity="0.85"/>
      <!-- Connection lines: center → satellites -->
      <line x1="6" y1="4.8" x2="6" y2="2.5" stroke="currentColor" stroke-width="0.9" opacity="0.5"/>
      <line x1="4.5" y1="7.2" x2="2.4" y2="8.2" stroke="currentColor" stroke-width="0.9" opacity="0.5"/>
      <line x1="7.5" y1="7.2" x2="9.6" y2="8.2" stroke="currentColor" stroke-width="0.9" opacity="0.5"/>
    </svg>
    <span class="dispatch-title">
      {#if allDone}
        {tools.length} {tools.length === 1 ? 'agente completado' : 'agentes completados'}
      {:else}
        {doneCount}/{tools.length} &mdash; ejecutando
      {/if}
    </span>
  </div>
  <div class="dispatch-list">
    {#each tools as tool (tool.id)}
      {@const done = tool.result !== undefined}
      <div class="dispatch-card" class:dispatch-card--done={done}>
        <div class="dispatch-card-icon" aria-hidden="true">
          {#if done}
            <svg viewBox="0 0 14 14" fill="none" width="14" height="14" class="dispatch-tick">
              <circle cx="7" cy="7" r="6" fill="#22c55e"/>
              <path d="M4.5 7l2 2 3-3" stroke="white" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          {:else}
            <span class="dispatch-spinner"></span>
          {/if}
        </div>
        <div class="dispatch-card-body">
          <span class="dispatch-card-name">{getAgentName(tool.input)}</span>
          {#if getDescription(tool.input)}
            <span class="dispatch-card-desc">{getDescription(tool.input)}</span>
          {/if}
        </div>
      </div>
    {/each}
  </div>
</div>

<style>
  .dispatch {
    border: 1px solid var(--ms-glass-border, rgba(255,255,255,0.6));
    border-radius: 10px;
    background: var(--ms-glass-surface, rgba(255,255,255,0.75));
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    overflow: hidden;
    margin: 2px 0 6px;
    box-shadow: 0 1px 4px rgba(0,0,0,0.06);
  }

  .dispatch-header {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 10px;
    background: rgba(242, 101, 34, 0.07);
    border-bottom: 1px solid rgba(242, 101, 34, 0.12);
    color: var(--ms-orange, #F26522);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.02em;
  }

  .dispatch-icon { flex-shrink: 0; }
  .dispatch-title { flex: 1; }

  .dispatch-list {
    display: flex;
    flex-direction: column;
    padding: 4px;
    gap: 2px;
  }

  .dispatch-card {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 8px;
    border-radius: 6px;
    background: rgba(255,255,255,0.5);
    border: 1px solid transparent;
    transition: background 0.25s ease, border-color 0.25s ease;
  }

  .dispatch-card--done {
    background: rgba(34, 197, 94, 0.07);
    border-color: rgba(34, 197, 94, 0.2);
  }

  .dispatch-card-icon {
    flex-shrink: 0;
    width: 16px;
    height: 16px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .dispatch-spinner {
    display: block;
    width: 13px;
    height: 13px;
    border-radius: 50%;
    border: 2px solid rgba(242, 101, 34, 0.2);
    border-top-color: var(--ms-orange, #F26522);
    animation: ms-spin 0.75s linear infinite;
  }

  @keyframes ms-spin {
    to { transform: rotate(360deg); }
  }

  .dispatch-tick {
    animation: ms-tick-pop 0.2s ease-out;
  }

  @keyframes ms-tick-pop {
    from { transform: scale(0.4); opacity: 0; }
    to   { transform: scale(1);   opacity: 1; }
  }

  .dispatch-card-body {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
  }

  .dispatch-card-name {
    font-size: 11.5px;
    font-weight: 600;
    color: var(--ms-text, #18181B);
    font-family: var(--ms-font-mono, 'JetBrains Mono', monospace);
  }

  .dispatch-card-desc {
    font-size: 10.5px;
    color: var(--ms-text-secondary, #71717A);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
</style>
