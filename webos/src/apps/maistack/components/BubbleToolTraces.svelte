<script lang="ts">
  import type { ToolUse } from '../domain/chat/Message';
  import ToolTrace from './ToolTrace.svelte';

  interface Props {
    tools: ToolUse[];
  }

  const { tools }: Props = $props();
</script>

{#if tools.length > 0}
  <div class="msg-phase msg-phase--tools">
    <div class="message-tool-traces">
      {#each tools as tool (tool.id)}
        <ToolTrace {tool} />
      {/each}
    </div>
  </div>
{/if}
