<script lang="ts">
  import type { AssistantSection } from '../domain/chat/MessageParser';
  import AgentRoster from './AgentRoster.svelte';
  import MarkdownBody from './MarkdownBody.svelte';

  interface Props {
    section: AssistantSection;
    showCursor: boolean;
  }

  const { section, showCursor }: Props = $props();
</script>

{#if section.kind === 'markdown'}
  <div class="msg-phase msg-phase--markdown">
    <div class="msg-bubble-content msg-bubble-content--md">
      <MarkdownBody content={section.content} />
      {#if showCursor}
        <span class="msg-bubble-cursor" aria-hidden="true">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="18" height="18" aria-hidden="true" focusable="false">
            <style>
              @keyframes ms-ldr-fade {
                0%, 100% { opacity: 0.3; }
                50% { opacity: 1; }
              }
              .ms-ldr-1 { animation: ms-ldr-fade 1.4s ease-in-out infinite; animation-delay: 0s; }
              .ms-ldr-2 { animation: ms-ldr-fade 1.4s ease-in-out infinite; animation-delay: 0.2s; }
              .ms-ldr-3 { animation: ms-ldr-fade 1.4s ease-in-out infinite; animation-delay: 0.4s; }
              .ms-ldr-4 { animation: ms-ldr-fade 1.4s ease-in-out infinite; animation-delay: 0.6s; }
              .ms-ldr-5 { animation: ms-ldr-fade 1.4s ease-in-out infinite; animation-delay: 0.8s; }
              .ms-ldr-6 { animation: ms-ldr-fade 1.4s ease-in-out infinite; animation-delay: 1s; }
              .ms-ldr-7 { animation: ms-ldr-fade 1.4s ease-in-out infinite; animation-delay: 1.2s; }
              @media (prefers-reduced-motion: reduce) {
                .ms-ldr-1,.ms-ldr-2,.ms-ldr-3,.ms-ldr-4,.ms-ldr-5,.ms-ldr-6,.ms-ldr-7 { animation: none; opacity: 1; }
              }
            </style>
            <rect class="ms-ldr-1" x="10" y="50" width="25" height="25" fill="#E8E8E8"/>
            <rect class="ms-ldr-2" x="35" y="30" width="25" height="25" fill="#E8E8E8"/>
            <rect class="ms-ldr-3" x="35" y="50" width="25" height="25" fill="#1E90FF"/>
            <rect class="ms-ldr-4" x="60" y="10" width="25" height="25" fill="#7FFF00"/>
            <rect class="ms-ldr-5" x="60" y="30" width="25" height="25" fill="#32CD32"/>
            <rect class="ms-ldr-6" x="35" y="70" width="25" height="25" fill="#E8E8E8"/>
            <rect class="ms-ldr-7" x="60" y="70" width="25" height="25" fill="#E8E8E8"/>
          </svg>
        </span>
      {/if}
    </div>
  </div>
{:else}
  <div class="msg-phase msg-phase--roster">
    <AgentRoster
      rows={section.rows}
      showIndex={section.showIndex}
      indexLabel={section.indexLabel}
      domainLabel={section.domainLabel}
      scopeLabel={section.scopeLabel}
    />
  </div>
{/if}
