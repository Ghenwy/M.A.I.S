<script lang="ts">
  type CheckStatus = 'idle' | 'checking' | 'ok' | 'error';

  interface Props {
    activeModelLabel?: string;
    providerCheckStatus?: CheckStatus;
    onCheckProvider?: () => void;
  }

  const { activeModelLabel = '', providerCheckStatus = 'idle', onCheckProvider }: Props = $props();
</script>

{#if activeModelLabel}
  <div class="sidebar-model-row">
    <button
      class="sidebar-model-chip"
      class:sidebar-model-chip--ok={providerCheckStatus === 'ok'}
      class:sidebar-model-chip--error={providerCheckStatus === 'error'}
      class:sidebar-model-chip--checking={providerCheckStatus === 'checking'}
      onclick={onCheckProvider}
      title="Click to verify connection"
      aria-label="Model: {activeModelLabel}. Status: {providerCheckStatus}. Click to verify."
    >
      <span
        class="smc-dot"
        class:smc-dot--ok={providerCheckStatus === 'ok'}
        class:smc-dot--error={providerCheckStatus === 'error'}
        class:smc-dot--checking={providerCheckStatus === 'checking'}
        aria-hidden="true"
      ></span>
      <span class="smc-label">{activeModelLabel}</span>
      <svg
        class="smc-icon"
        class:smc-icon--spin={providerCheckStatus === 'checking'}
        viewBox="0 0 14 14"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        width="11"
        height="11"
        aria-hidden="true"
      >
        <path d="M12 7A5 5 0 1 1 7 2" stroke-linecap="round" />
        <path d="M7 2l2-2M7 2l2 2" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </button>
  </div>
{/if}
