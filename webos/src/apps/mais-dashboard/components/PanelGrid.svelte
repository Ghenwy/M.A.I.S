<script lang="ts">
  import type { EventBus } from '../../../ipc/types';
  import type { PanelId } from '../domain/dashboard/types';
  import type { SvelteComponentModule } from '../domain/dashboard/types';
  import { getPanelLayoutClass } from '../domain/dashboard';
  import TabContent from './TabContent.svelte';
  import TierDonut from '../widgets/TierDonut.svelte';
  import AgentUsageDonut from '../widgets/AgentUsageDonut.svelte';
  import ChangelogWidget from '../widgets/ChangelogWidget.svelte';
  import CostWidget from '../widgets/CostWidget.svelte';

  interface Props {
    activePanel: PanelId;
    panelPromises: Record<string, Promise<SvelteComponentModule>>;
    bus: EventBus;
    windowId?: string;
  }

  let { activePanel, panelPromises, bus, windowId }: Props = $props();

  type PanelDef = {
    id: string;
    col?: string;
    label: string;
    error: string;
    hasWindowId?: boolean;
    noBus?: boolean;
  };

  const panels = $derived.by((): PanelDef[] => {
    switch (activePanel) {
      case 'overview':
        return [
          { id: 'overview-observatory', col: 'col-main', label: 'Loading Observatory...', error: 'Failed to load Observatory panel.' },
        ];
      case 'memory':
        return [
          { id: 'memory-explorer', label: 'Loading Memory Explorer...', error: 'Failed to load Memory Explorer.' },
          { id: 'memory-cascade', label: 'Loading Cascade Tree...', error: 'Failed to load Cascade Tree.' },
          { id: 'memory-economics', label: 'Loading Usage Economics...', error: 'Failed to load Usage Economics.' },
        ];
      case 'agents':
        return [
          { id: 'agents-roster', label: 'Loading Agent Roster...', error: 'Failed to load Agent Roster.' },
          { id: 'agents-insights', label: 'Loading Agent Insights...', error: 'Failed to load Agent Insights.' },
          { id: 'agents-activity', label: 'Loading Activity Panel...', error: 'Failed to load Activity Panel.' },
        ];
      case 'plans':
        return [
          { id: 'plans-analytics', col: 'col-full', label: 'Loading Plans Analytics...', error: 'Failed to load Plans Analytics.' },
        ];
      case 'intelligence':
        return [
          { id: 'intel-engine', col: 'col-main', label: 'Loading Intelligence Engine...', error: 'Failed to load Intelligence Engine.' },
          { id: 'intel-remediation', col: 'col-main', label: 'Loading Remediation CoPilot...', error: 'Failed to load Remediation CoPilot.' },
          { id: 'intel-session', col: 'col-side', label: 'Loading Session Intelligence...', error: 'Failed to load Session Intelligence.' },
          { id: 'intel-report', col: 'col-side', label: 'Loading Report Generator...', error: 'Failed to load Report Generator.' },
        ];
      case 'quality':
        return [
          { id: 'quality-cleancode', col: 'col-full', label: 'Loading CleanCode Panel...', error: 'Failed to load CleanCode Panel.' },
          { id: 'quality-benchmark', col: 'col-full', label: 'Loading Benchmark Panel...', error: 'Failed to load Benchmark Panel.' },
          { id: 'quality-studio', col: 'col-full', label: 'Loading Agent Studio Panel...', error: 'Failed to load Agent Studio Panel.' },
        ];
      case 'tools':
        return [
          { id: 'tools-terminal', col: 'col-main', label: 'Loading Terminal...', error: 'Failed to load Terminal Overlay.', hasWindowId: true },
          { id: 'tools-telegram', col: 'col-side', label: 'Loading Telegram Panel...', error: 'Failed to load Telegram Panel.' },
          { id: 'tools-alerts', col: 'col-side', label: 'Loading Alert Thresholds...', error: 'Failed to load Alert Thresholds.', noBus: true },
        ];
      case 'github':
        return [
          { id: 'github-panel', col: 'col-full', label: 'Loading GitHub Panel...', error: 'Failed to load GitHub Panel.' },
        ];
      default:
        return [];
    }
  });
</script>

<div class="{getPanelLayoutClass(activePanel)}">
  {#if activePanel === 'overview'}
    <div class="col-main">
      {#each panels as panel}
        <TabContent
          panelPromise={panelPromises[panel.id]}
          loadingLabel={panel.label}
          errorMessage={panel.error}
          bus={bus}
        />
      {/each}
    </div>
    <div class="col-side">
      <TierDonut />
      <AgentUsageDonut />
      <ChangelogWidget {bus} />
      <CostWidget />
    </div>
  {:else if activePanel === 'memory'}
    {#each panels as panel, i}
      {#if i === 0}
        <TabContent
          panelPromise={panelPromises[panel.id]}
          loadingLabel={panel.label}
          errorMessage={panel.error}
          bus={bus}
        />
      {/if}
    {/each}
    <div class="split-row">
      {#each panels as panel, i}
        {#if i > 0}
          <TabContent
            panelPromise={panelPromises[panel.id]}
            loadingLabel={panel.label}
            errorMessage={panel.error}
            bus={bus}
          />
        {/if}
      {/each}
    </div>
  {:else}
    {#each ['col-main', 'col-side', 'col-full'] as col}
      <div class={col}>
        {#each panels as panel}
          {#if panel.col === col}
            <TabContent
              panelPromise={panelPromises[panel.id]}
              loadingLabel={panel.label}
              errorMessage={panel.error}
              bus={panel.noBus ? undefined : bus}
              windowId={panel.hasWindowId ? windowId : undefined}
            />
          {/if}
        {/each}
      </div>
    {/each}
  {/if}
</div>


<style>
  .col-full {
    display: flex;
    flex-direction: column;
    gap: var(--mais-space-4);
    overflow-y: auto;
    min-height: 0;
  }

  .col-main, .col-side {
    display: flex;
    flex-direction: column;
    gap: var(--mais-space-4);
    overflow-y: auto;
    min-height: 0;
  }

  .col-main { flex: 1; }

  .panel-stack {
    display: flex;
    flex-direction: column;
    gap: var(--mais-space-4);
    height: 100%;
    overflow-y: auto;
  }

  .split-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--mais-space-4);
  }

  .panel-overview { grid-template-columns: 1fr 300px; }
  .panel-intel    { grid-template-columns: 1fr 300px; }
  .panel-tools    { grid-template-columns: 1fr 260px; }
  .panel-github   { grid-template-columns: 1fr; }
</style>
