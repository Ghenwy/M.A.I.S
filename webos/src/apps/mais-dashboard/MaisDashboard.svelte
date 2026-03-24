<script lang="ts">
  import type { EventBus } from '../../ipc/types';
  import { onDestroy } from 'svelte';
  import { SettingsService } from '../../services/SettingsService';

  import { NAV_TABS, type PanelId, type ThemeMode, restoreSavedPanel, saveActivePanel, PANEL_LOADERS, getPanelIdsForTab } from './domain/dashboard';
  import type { SvelteComponentModule } from './domain/dashboard/types';

  import VitalsBar from './components/VitalsBar.svelte';
  import DashboardHeader from './components/DashboardHeader.svelte';
  import PanelGrid from './components/PanelGrid.svelte';

  interface Props { bus: EventBus; windowId?: string; }
  const { bus, windowId }: Props = $props();

  let theme = $state<ThemeMode>((SettingsService.getSync('theme') as ThemeMode | null) ?? 'dark');
  let activePanel = $state<PanelId>(restoreSavedPanel());

  $effect(() => { saveActivePanel(activePanel); });

  const unsubTheme = bus.on('theme:change', (ev: { mode: 'light' | 'dark' }) => { theme = ev.mode; });
  onDestroy(() => { unsubTheme(); });

  const emptyPanelModule: SvelteComponentModule = {
    default: (() => null) as unknown as SvelteComponentModule['default'],
  };

  const panelCache = new Map<string, Promise<SvelteComponentModule>>();
  const loadPanel = (id: string) => {
    if (!panelCache.has(id)) {
      const loader = PANEL_LOADERS[id] ?? (() => Promise.resolve(emptyPanelModule));
      panelCache.set(id, loader());
    }
    const panelPromise = panelCache.get(id);
    if (!panelPromise) {
      throw new Error(`Missing panel loader for ${id}`);
    }
    return panelPromise;
  };

  const panelPromises = $derived.by(() => {
    const ids = getPanelIdsForTab(activePanel);
    return Object.fromEntries(ids.map(id => [id, loadPanel(id)]));
  });
</script>

<div class="mais-dashboard" data-theme={theme} aria-label="MAIS+ Dashboard">
  <a href="#main-content" class="skip-link">Skip to main content</a>

  <VitalsBar {bus} {windowId} {theme} />

  <DashboardHeader
    activePanel={activePanel}
    tabs={NAV_TABS}
    onSelectTab={(id) => { activePanel = id; }}
  />

  <main id="main-content" class="dashboard-content" aria-live="polite">
    <PanelGrid {activePanel} panelPromises={panelPromises} {bus} {windowId} />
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

    --mais-bg-elevated:      rgba(16, 16, 40, 0.95);
    --mais-bg-elevated-soft: rgba(22, 22, 52, 0.92);

    --db-text:       rgba(255, 255, 255, 0.92);
    --db-text-dim:   rgba(255, 255, 255, 0.70);
    --db-text-mute:  rgba(255, 255, 255, 0.62);
    --db-text-faint: rgba(255, 255, 255, 0.70);

    --db-border:      rgba(255, 255, 255, 0.12);
    --db-border-sub:  rgba(255, 255, 255, 0.06);
    --db-card-border: rgba(30, 144, 255, 0.22);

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

  .skip-link:focus {
    top: 0;
    outline: none;
    box-shadow: var(--mais-shadow-focus);
  }

  .dashboard-content {
    flex: 1;
    overflow-y: auto;
    padding: var(--mais-space-4);
    display: flex;
    flex-direction: column;
    gap: var(--mais-space-4);
    min-height: 0;
  }

  .dashboard-content::-webkit-scrollbar {
    width: 5px;
  }

  .dashboard-content::-webkit-scrollbar-track {
    background: transparent;
  }

  .dashboard-content::-webkit-scrollbar-thumb {
    background: var(--db-card-border);
    border-radius: 3px;
  }

  @media (prefers-reduced-motion: reduce) {
    .skip-link { transition: none; }
  }
</style>
