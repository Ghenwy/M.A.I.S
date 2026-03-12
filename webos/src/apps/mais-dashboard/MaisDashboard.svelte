<script lang="ts">
  import type { EventBus } from '../../ipc/types';
  import { onDestroy } from 'svelte';
  import { SettingsService } from '../../services/SettingsService';
  import VitalsBar from './components/VitalsBar.svelte';
  import ChangelogWidget from './widgets/ChangelogWidget.svelte';
  import TierDonut from './widgets/TierDonut.svelte';
  import AgentUsageDonut from './widgets/AgentUsageDonut.svelte';
  import CostWidget from './widgets/CostWidget.svelte';
  import AgentObservatory from './components/AgentObservatory.svelte';
  import IntelligenceEngine from './components/IntelligenceEngine.svelte';
  import RemediationCoPilot from './components/RemediationCoPilot.svelte';
  import SessionIntelligence from './components/SessionIntelligence.svelte';
  import ReportGenerator from './components/ReportGenerator.svelte';
  import MemoryExplorer from './components/MemoryExplorer.svelte';
  import AgentRoster from './components/AgentRoster.svelte';
  import AgentInsightsPanel from './components/AgentInsightsPanel.svelte';
  import ActivityTriPanel from './components/ActivityTriPanel.svelte';
  import TelegramPanel from './components/TelegramPanel.svelte';
  import TerminalOverlay from './components/TerminalOverlay.svelte';
  import AlertThresholds from './components/AlertThresholds.svelte';
  import CascadeTree from './components/CascadeTree.svelte';
  import UsageEconomics from './components/UsageEconomics.svelte';
  import GithubPanel from './components/GithubPanel.svelte';
  import CleanCodePanel from './components/CleanCodePanel.svelte';
  import AgentBenchmarkPanel from './components/AgentBenchmarkPanel.svelte';
  import PlanAnalytics from './components/PlanAnalytics.svelte';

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
        <div class="col-main">
          <AgentObservatory {bus} />
        </div>
        <div class="col-side">
          <TierDonut />
          <AgentUsageDonut />
          <ChangelogWidget {bus} />
          <CostWidget />
        </div>

      {:else if activePanel === 'memory'}
        <MemoryExplorer {bus} />
        <div class="split-row">
          <CascadeTree {bus} />
          <UsageEconomics {bus} />
        </div>

      {:else if activePanel === 'agents'}
        <AgentRoster {bus} />
        <AgentInsightsPanel {bus} />
        <ActivityTriPanel {bus} />

      {:else if activePanel === 'plans'}
        <div class="col-full">
          <PlanAnalytics {bus} />
        </div>

      {:else if activePanel === 'intelligence'}
        <div class="col-main">
          <IntelligenceEngine {bus} />
          <RemediationCoPilot {bus} />
        </div>
        <div class="col-side">
          <SessionIntelligence {bus} />
          <ReportGenerator {bus} />
        </div>

      {:else if activePanel === 'quality'}
        <div class="col-full">
          <CleanCodePanel {bus} />
          <AgentBenchmarkPanel {bus} />
        </div>

      {:else if activePanel === 'tools'}
        <div class="col-main">
          <TerminalOverlay {bus} {windowId} />
        </div>
        <div class="col-side">
          <TelegramPanel {bus} />
          <AlertThresholds />
        </div>

      {:else if activePanel === 'github'}
        <div class="col-full">
          <GithubPanel {bus} />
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

  @media (prefers-reduced-motion: reduce) {
    .nav-tab, .skip-link { transition: none; }
  }
</style>
