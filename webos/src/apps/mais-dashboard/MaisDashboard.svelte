<script lang="ts">
  // PERF-001: Dynamic panel imports — each tab loads its own JS chunk on first activation.
  // Initial bundle reduction: ~500KB JS by deferring 16 heavy panel components.
  // Only VitalsBar (always visible) and 4 small Overview widgets remain eager.
  import type { EventBus } from '../../ipc/types';
  import type { Component } from 'svelte';
  import { onDestroy } from 'svelte';
  import { SettingsService } from '../../services/SettingsService';
  // Eager: always rendered (VitalsBar) + small Overview widgets (<15KB each)
  import VitalsBar from './components/VitalsBar.svelte';
  import ChangelogWidget from './widgets/ChangelogWidget.svelte';
  import TierDonut from './widgets/TierDonut.svelte';
  import AgentUsageDonut from './widgets/AgentUsageDonut.svelte';
  import CostWidget from './widgets/CostWidget.svelte';

  interface Props { bus: EventBus; windowId?: string; }
  const { bus, windowId }: Props = $props();

  type ThemeMode = 'light' | 'dark';

  // Restore saved panel (G-06)
  const _savedPanel = (() => {
    try { return localStorage.getItem('mais-dashboard-panel') ?? 'overview'; } catch { return 'overview'; }
  })();

  let theme = $state<ThemeMode>((SettingsService.getSync('theme') as ThemeMode | null) ?? 'dark');
  let activePanel = $state<string>(_savedPanel);

  // G-06: Persist active panel
  $effect(() => {
    try { localStorage.setItem('mais-dashboard-panel', activePanel); } catch { /* storage unavailable */ }
  });

  const unsubTheme = bus.on('theme:change', (ev: { mode: 'light' | 'dark' }) => {
    theme = ev.mode;
  });

  onDestroy(() => { unsubTheme(); });

  type PanelId = 'overview' | 'memory' | 'agents' | 'plans' | 'intelligence' | 'quality' | 'tools' | 'github';

  const NAV_TABS = [
    { id: 'overview',      label: 'Overview' },
    { id: 'memory',        label: 'Memory' },
    { id: 'agents',        label: 'Agents' },
    { id: 'plans',         label: 'Plans' },
    { id: 'intelligence',  label: 'Intelligence' },
    { id: 'quality',       label: 'Quality' },
    { id: 'tools',         label: 'Tools' },
    { id: 'github',        label: 'GitHub' },
  ] as const;

  function getPanelLayoutClass(panelId: PanelId): string {
    const layoutMap: Record<PanelId, string> = {
      'overview': 'panel-overview',
      'memory': 'panel-stack',
      'agents': 'panel-stack',
      'plans': 'panel-plans',
      'intelligence': 'panel-intel',
      'quality': 'panel-quality',
      'tools': 'panel-tools',
      'github': 'panel-github',
    };
    return layoutMap[panelId] || 'panel-overview';
  }

  // ---- Lazy panel loaders ----
  // Each dynamic import() produces a separate Vite chunk (named via vite.config.ts manualChunks).
  // Promises are cached in a Map so re-selecting a tab does not re-fetch the chunk.

  type SvelteComponentModule = { default: Component<any> };

  const panelCache = new Map<string, Promise<SvelteComponentModule>>();

  function loadPanel(panel: string): Promise<SvelteComponentModule> {
    if (!panelCache.has(panel)) {
      let p: Promise<SvelteComponentModule>;
      switch (panel) {
        case 'overview-observatory':
          p = import('./components/AgentObservatory.svelte') as Promise<SvelteComponentModule>;
          break;
        case 'memory-explorer':
          p = import('./components/MemoryExplorer.svelte') as Promise<SvelteComponentModule>;
          break;
        case 'memory-cascade':
          p = import('./components/CascadeTree.svelte') as Promise<SvelteComponentModule>;
          break;
        case 'memory-economics':
          p = import('./components/UsageEconomics.svelte') as Promise<SvelteComponentModule>;
          break;
        case 'agents-roster':
          p = import('./components/AgentRoster.svelte') as Promise<SvelteComponentModule>;
          break;
        case 'agents-insights':
          p = import('./components/AgentInsightsPanel.svelte') as Promise<SvelteComponentModule>;
          break;
        case 'agents-activity':
          p = import('./components/ActivityTriPanel.svelte') as Promise<SvelteComponentModule>;
          break;
        case 'plans-analytics':
          p = import('./components/PlanAnalytics.svelte') as Promise<SvelteComponentModule>;
          break;
        case 'intel-engine':
          p = import('./components/IntelligenceEngine.svelte') as Promise<SvelteComponentModule>;
          break;
        case 'intel-remediation':
          p = import('./components/RemediationCoPilot.svelte') as Promise<SvelteComponentModule>;
          break;
        case 'intel-session':
          p = import('./components/SessionIntelligence.svelte') as Promise<SvelteComponentModule>;
          break;
        case 'intel-report':
          p = import('./components/ReportGenerator.svelte') as Promise<SvelteComponentModule>;
          break;
        case 'quality-cleancode':
          p = import('./components/CleanCodePanel.svelte') as Promise<SvelteComponentModule>;
          break;
        case 'quality-benchmark':
          p = import('./components/AgentBenchmarkPanel.svelte') as Promise<SvelteComponentModule>;
          break;
        case 'quality-studio':
          p = import('./components/AgentStudioPanel.svelte') as Promise<SvelteComponentModule>;
          break;
        case 'tools-terminal':
          p = import('./components/TerminalOverlay.svelte') as Promise<SvelteComponentModule>;
          break;
        case 'tools-telegram':
          p = import('./components/TelegramPanel.svelte') as Promise<SvelteComponentModule>;
          break;
        case 'tools-alerts':
          p = import('./components/AlertThresholds.svelte') as Promise<SvelteComponentModule>;
          break;
        case 'github-panel':
          p = import('./components/GithubPanel.svelte') as Promise<SvelteComponentModule>;
          break;
        default:
          p = Promise.resolve({ default: null as unknown as Component<any> });
      }
      panelCache.set(panel, p);
    }
    return panelCache.get(panel)!;
  }

  // Derived promises — only created when the matching tab is active.
  // Using $derived ensures reactivity without extra state variables.
  const overviewObservatoryP  = $derived(activePanel === 'overview'      ? loadPanel('overview-observatory') : null);
  const memoryExplorerP       = $derived(activePanel === 'memory'        ? loadPanel('memory-explorer') : null);
  const memoryCascadeP        = $derived(activePanel === 'memory'        ? loadPanel('memory-cascade') : null);
  const memoryEconomicsP      = $derived(activePanel === 'memory'        ? loadPanel('memory-economics') : null);
  const agentsRosterP         = $derived(activePanel === 'agents'        ? loadPanel('agents-roster') : null);
  const agentsInsightsP       = $derived(activePanel === 'agents'        ? loadPanel('agents-insights') : null);
  const agentsActivityP       = $derived(activePanel === 'agents'        ? loadPanel('agents-activity') : null);
  const plansAnalyticsP       = $derived(activePanel === 'plans'         ? loadPanel('plans-analytics') : null);
  const intelEngineP          = $derived(activePanel === 'intelligence'  ? loadPanel('intel-engine') : null);
  const intelRemediationP     = $derived(activePanel === 'intelligence'  ? loadPanel('intel-remediation') : null);
  const intelSessionP         = $derived(activePanel === 'intelligence'  ? loadPanel('intel-session') : null);
  const intelReportP          = $derived(activePanel === 'intelligence'  ? loadPanel('intel-report') : null);
  const qualityCleanCodeP     = $derived(activePanel === 'quality'       ? loadPanel('quality-cleancode') : null);
  const qualityBenchmarkP     = $derived(activePanel === 'quality'       ? loadPanel('quality-benchmark') : null);
  const qualityStudioP        = $derived(activePanel === 'quality'       ? loadPanel('quality-studio') : null);
  const toolsTerminalP        = $derived(activePanel === 'tools'         ? loadPanel('tools-terminal') : null);
  const toolsTelegramP        = $derived(activePanel === 'tools'         ? loadPanel('tools-telegram') : null);
  const toolsAlertsP          = $derived(activePanel === 'tools'         ? loadPanel('tools-alerts') : null);
  const githubPanelP          = $derived(activePanel === 'github'        ? loadPanel('github-panel') : null);
</script>

<div class="mais-dashboard" data-theme={theme} aria-label="MAIS+ Dashboard">
  <a href="#main-content" class="skip-link">Skip to main content</a>

  <VitalsBar {bus} {windowId} {theme} />

  <nav class="dashboard-nav" aria-label="Dashboard sections">
    {#each NAV_TABS as tab}
      <button
        class="nav-tab"
        class:active={activePanel === tab.id}
        role="tab"
        aria-selected={activePanel === tab.id}
        aria-controls="panel-{tab.id}"
        onclick={() => { activePanel = tab.id; }}
      >
        {tab.label}
      </button>
    {/each}
  </nav>

  <main id="main-content" class="dashboard-content" aria-live="polite">
    <div class="{getPanelLayoutClass(activePanel as PanelId)}">

      {#if activePanel === 'overview'}
        <!-- Overview: AgentObservatory loaded lazily; small widgets remain eager -->
        <div class="col-main">
          {#if overviewObservatoryP}
            {#await overviewObservatoryP}
              <div class="panel-skeleton" aria-busy="true" aria-label="Loading Observatory..."></div>
            {:then mod}
              <svelte:component this={mod.default} {bus} />
            {:catch}
              <p class="panel-error">Failed to load Observatory panel.</p>
            {/await}
          {/if}
        </div>
        <div class="col-side">
          <TierDonut />
          <AgentUsageDonut />
          <ChangelogWidget {bus} />
          <CostWidget />
        </div>

      {:else if activePanel === 'memory'}
        {#if memoryExplorerP}
          {#await memoryExplorerP}
            <div class="panel-skeleton" aria-busy="true" aria-label="Loading Memory Explorer..."></div>
          {:then mod}
            <svelte:component this={mod.default} {bus} />
          {:catch}
            <p class="panel-error">Failed to load Memory Explorer.</p>
          {/await}
        {/if}
        <div class="split-row">
          {#if memoryCascadeP}
            {#await memoryCascadeP}
              <div class="panel-skeleton" aria-busy="true" aria-label="Loading Cascade Tree..."></div>
            {:then mod}
              <svelte:component this={mod.default} {bus} />
            {:catch}
              <p class="panel-error">Failed to load Cascade Tree.</p>
            {/await}
          {/if}
          {#if memoryEconomicsP}
            {#await memoryEconomicsP}
              <div class="panel-skeleton" aria-busy="true" aria-label="Loading Usage Economics..."></div>
            {:then mod}
              <svelte:component this={mod.default} {bus} />
            {:catch}
              <p class="panel-error">Failed to load Usage Economics.</p>
            {/await}
          {/if}
        </div>

      {:else if activePanel === 'agents'}
        {#if agentsRosterP}
          {#await agentsRosterP}
            <div class="panel-skeleton" aria-busy="true" aria-label="Loading Agent Roster..."></div>
          {:then mod}
            <svelte:component this={mod.default} {bus} />
          {:catch}
            <p class="panel-error">Failed to load Agent Roster.</p>
          {/await}
        {/if}
        {#if agentsInsightsP}
          {#await agentsInsightsP}
            <div class="panel-skeleton" aria-busy="true" aria-label="Loading Agent Insights..."></div>
          {:then mod}
            <svelte:component this={mod.default} {bus} />
          {:catch}
            <p class="panel-error">Failed to load Agent Insights.</p>
          {/await}
        {/if}
        {#if agentsActivityP}
          {#await agentsActivityP}
            <div class="panel-skeleton" aria-busy="true" aria-label="Loading Activity Panel..."></div>
          {:then mod}
            <svelte:component this={mod.default} {bus} />
          {:catch}
            <p class="panel-error">Failed to load Activity Panel.</p>
          {/await}
        {/if}

      {:else if activePanel === 'plans'}
        <div class="col-full">
          {#if plansAnalyticsP}
            {#await plansAnalyticsP}
              <div class="panel-skeleton" aria-busy="true" aria-label="Loading Plans Analytics..."></div>
            {:then mod}
              <svelte:component this={mod.default} {bus} />
            {:catch}
              <p class="panel-error">Failed to load Plans Analytics.</p>
            {/await}
          {/if}
        </div>

      {:else if activePanel === 'intelligence'}
        <div class="col-main">
          {#if intelEngineP}
            {#await intelEngineP}
              <div class="panel-skeleton" aria-busy="true" aria-label="Loading Intelligence Engine..."></div>
            {:then mod}
              <svelte:component this={mod.default} {bus} />
            {:catch}
              <p class="panel-error">Failed to load Intelligence Engine.</p>
            {/await}
          {/if}
          {#if intelRemediationP}
            {#await intelRemediationP}
              <div class="panel-skeleton" aria-busy="true" aria-label="Loading Remediation CoPilot..."></div>
            {:then mod}
              <svelte:component this={mod.default} {bus} />
            {:catch}
              <p class="panel-error">Failed to load Remediation CoPilot.</p>
            {/await}
          {/if}
        </div>
        <div class="col-side">
          {#if intelSessionP}
            {#await intelSessionP}
              <div class="panel-skeleton" aria-busy="true" aria-label="Loading Session Intelligence..."></div>
            {:then mod}
              <svelte:component this={mod.default} {bus} />
            {:catch}
              <p class="panel-error">Failed to load Session Intelligence.</p>
            {/await}
          {/if}
          {#if intelReportP}
            {#await intelReportP}
              <div class="panel-skeleton" aria-busy="true" aria-label="Loading Report Generator..."></div>
            {:then mod}
              <svelte:component this={mod.default} {bus} />
            {:catch}
              <p class="panel-error">Failed to load Report Generator.</p>
            {/await}
          {/if}
        </div>

      {:else if activePanel === 'quality'}
        <div class="col-full">
          {#if qualityCleanCodeP}
            {#await qualityCleanCodeP}
              <div class="panel-skeleton" aria-busy="true" aria-label="Loading CleanCode Panel..."></div>
            {:then mod}
              <svelte:component this={mod.default} {bus} />
            {:catch}
              <p class="panel-error">Failed to load CleanCode Panel.</p>
            {/await}
          {/if}
          {#if qualityBenchmarkP}
            {#await qualityBenchmarkP}
              <div class="panel-skeleton" aria-busy="true" aria-label="Loading Benchmark Panel..."></div>
            {:then mod}
              <svelte:component this={mod.default} {bus} />
            {:catch}
              <p class="panel-error">Failed to load Benchmark Panel.</p>
            {/await}
          {/if}
          {#if qualityStudioP}
            {#await qualityStudioP}
              <div class="panel-skeleton" aria-busy="true" aria-label="Loading Agent Studio Panel..."></div>
            {:then mod}
              <svelte:component this={mod.default} {bus} />
            {:catch}
              <p class="panel-error">Failed to load Agent Studio Panel.</p>
            {/await}
          {/if}
        </div>

      {:else if activePanel === 'tools'}
        <div class="col-main">
          {#if toolsTerminalP}
            {#await toolsTerminalP}
              <div class="panel-skeleton" aria-busy="true" aria-label="Loading Terminal..."></div>
            {:then mod}
              <svelte:component this={mod.default} {bus} {windowId} />
            {:catch}
              <p class="panel-error">Failed to load Terminal Overlay.</p>
            {/await}
          {/if}
        </div>
        <div class="col-side">
          {#if toolsTelegramP}
            {#await toolsTelegramP}
              <div class="panel-skeleton" aria-busy="true" aria-label="Loading Telegram Panel..."></div>
            {:then mod}
              <svelte:component this={mod.default} {bus} />
            {:catch}
              <p class="panel-error">Failed to load Telegram Panel.</p>
            {/await}
          {/if}
          {#if toolsAlertsP}
            {#await toolsAlertsP}
              <div class="panel-skeleton" aria-busy="true" aria-label="Loading Alert Thresholds..."></div>
            {:then mod}
              <svelte:component this={mod.default} />
            {:catch}
              <p class="panel-error">Failed to load Alert Thresholds.</p>
            {/await}
          {/if}
        </div>

      {:else if activePanel === 'github'}
        <div class="col-full">
          {#if githubPanelP}
            {#await githubPanelP}
              <div class="panel-skeleton" aria-busy="true" aria-label="Loading GitHub Panel..."></div>
            {:then mod}
              <svelte:component this={mod.default} {bus} />
            {:catch}
              <p class="panel-error">Failed to load GitHub Panel.</p>
            {/await}
          {/if}
        </div>
      {/if}

    </div>
  </main>
</div>

<style>
  .mais-dashboard {
    --mais-navy: #0B0B45;
    --mais-blue: #1E90FF;
    --mais-cyan: #00BFFF;
    --mais-sky: #87CEEB;
    --mais-green: #22c55e;
    --mais-lime: #86efac;
    --mais-ink: #333333;
    --mais-white: #FFFFFF;
    /* Surface tokens — match WebOS dark windows, not saturated blue */
    --mais-bg-elevated:      rgba(16, 16, 40, 0.95);
    --mais-bg-elevated-soft: rgba(22, 22, 52, 0.92);
    /* Semantic text tokens */
    --db-text:       rgba(255, 255, 255, 0.92);
    --db-text-dim:   rgba(255, 255, 255, 0.70);
    --db-text-mute:  rgba(255, 255, 255, 0.62);
    --db-text-faint: rgba(255, 255, 255, 0.70);
    /* Semantic border tokens */
    --db-border:      rgba(255, 255, 255, 0.12);
    --db-border-sub:  rgba(255, 255, 255, 0.06);
    --db-card-border: rgba(30, 144, 255, 0.22);
    /* Semantic surface tokens */
    --db-hover:  rgba(255, 255, 255, 0.05);
    --db-sunken: rgba(0, 0, 0, 0.18);
    --mais-shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.30);
    --mais-shadow-md: 0 4px 12px rgba(0, 0, 0, 0.35);
    --mais-shadow-lg: 0 10px 15px rgba(0, 0, 0, 0.35), 0 4px 6px rgba(0, 0, 0, 0.18);
    --mais-shadow-focus: 0 0 0 3px rgba(30, 144, 255, 0.40);
    --mais-space-1: 0.25rem;
    --mais-space-2: 0.5rem;
    --mais-space-3: 0.75rem;
    --mais-space-4: 1rem;
    --mais-space-6: 1.5rem;
    --mais-space-8: 2rem;
    --mais-text-xs: 0.75rem;
    --mais-text-sm: 0.875rem;
    --mais-text-base: 1rem;
    --mais-text-lg: 1.125rem;
    --mais-text-xl: 1.25rem;
    --mais-text-2xl: 1.5rem;
    --mais-radius-sm: 4px;
    --mais-radius-md: 8px;
    --mais-radius-lg: 12px;
    font-family: 'DM Sans', sans-serif;
    background: rgba(10, 10, 26, 0.92);
    backdrop-filter: blur(24px);
    -webkit-backdrop-filter: blur(24px);
    color: var(--db-text);
    height: 100%;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    position: relative;
  }

  /* Light mode overrides: white/neutral surfaces, navy text */
  .mais-dashboard[data-theme="light"] {
    --mais-bg-elevated:      rgba(248, 250, 252, 0.97);
    --mais-bg-elevated-soft: rgba(241, 245, 249, 0.96);
    --db-text:       rgba(11, 11, 69, 0.92);
    --db-text-dim:   rgba(11, 11, 69, 0.65);
    --db-text-mute:  rgba(11, 11, 69, 0.62);
    --db-text-faint: rgba(11, 11, 69, 0.60);
    --db-border:      rgba(11, 11, 69, 0.12);
    --db-border-sub:  rgba(11, 11, 69, 0.07);
    --db-card-border: rgba(30, 144, 255, 0.20);
    --db-hover:  rgba(11, 11, 69, 0.04);
    --db-sunken: rgba(11, 11, 69, 0.05);
    background: rgba(248, 250, 255, 0.96);
  }

  .skip-link {
    position: absolute;
    top: -48px;
    left: 0;
    background: var(--mais-green);
    color: var(--mais-navy);
    padding: var(--mais-space-2) var(--mais-space-4);
    font-weight: 600;
    font-size: var(--mais-text-sm);
    z-index: var(--z-notification);
    text-decoration: none;
    border-radius: 0 0 var(--mais-radius-sm) 0;
    transition: top 0.15s;
  }
  .skip-link:focus { top: 0; outline: none; box-shadow: var(--mais-shadow-focus); }

  .dashboard-nav {
    display: flex;
    gap: 2px;
    padding: var(--mais-space-2) var(--mais-space-4);
    background: var(--mais-bg-elevated);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    border-bottom: 1px solid var(--db-card-border);
    flex-shrink: 0;
  }

  .nav-tab {
    background: transparent;
    border: none;
    color: var(--db-text-mute);
    font-family: 'DM Sans', sans-serif;
    font-size: var(--mais-text-sm);
    font-weight: 500;
    padding: var(--mais-space-2) var(--mais-space-3);
    border-radius: var(--mais-radius-sm);
    cursor: pointer;
    transition: color 0.15s, background 0.15s;
    white-space: nowrap;
    border-bottom: 2px solid transparent;
  }
  .nav-tab:hover { color: var(--db-text); background: var(--db-hover); }
  .nav-tab.active {
    color: var(--mais-green);
    background: rgba(34, 197, 94, 0.10);
    font-weight: 600;
    border-bottom-color: var(--mais-green);
  }
  .nav-tab:focus-visible { outline: none; box-shadow: var(--mais-shadow-focus); }

  .dashboard-content {
    flex: 1;
    overflow-y: auto;
    padding: var(--mais-space-4);
    display: flex;
    flex-direction: column;
    gap: var(--mais-space-4);
    min-height: 0;
  }
  .dashboard-content::-webkit-scrollbar { width: 5px; }
  .dashboard-content::-webkit-scrollbar-track { background: transparent; }
  .dashboard-content::-webkit-scrollbar-thumb { background: var(--db-card-border); border-radius: 3px; }

  .panel-grid {
    display: grid;
    gap: var(--mais-space-4);
    height: 100%;
    min-height: 0;
  }
  .panel-overview { grid-template-columns: 1fr 300px; }
  .panel-intel    { grid-template-columns: 1fr 300px; }
  .panel-tools    { grid-template-columns: 1fr 260px; }
  .panel-github   { grid-template-columns: 1fr; }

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

  /* Panel loading skeleton — lightweight placeholder shown during chunk fetch */
  .panel-skeleton {
    background: linear-gradient(90deg, var(--db-hover) 25%, var(--db-border-sub) 50%, var(--db-hover) 75%);
    background-size: 200% 100%;
    animation: skeleton-shimmer 1.4s ease infinite;
    border-radius: var(--mais-radius-md);
    min-height: 120px;
    width: 100%;
  }

  /* Respect reduced-motion: static placeholder instead of animation */
  @media (prefers-reduced-motion: reduce) {
    .panel-skeleton { animation: none; background: var(--db-hover); }
  }

  @keyframes skeleton-shimmer {
    0%   { background-position: 200% 0; }
    100% { background-position: -200% 0; }
  }

  .panel-error {
    color: var(--mais-blue);
    font-size: var(--mais-text-sm);
    padding: var(--mais-space-4);
    border: 1px solid var(--db-border);
    border-radius: var(--mais-radius-md);
    background: var(--db-sunken);
  }

  @media (prefers-reduced-motion: reduce) {
    .nav-tab, .skip-link { transition: none; }
  }
</style>
