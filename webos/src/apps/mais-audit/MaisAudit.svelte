<script lang="ts">
  /**
   * MAIS Audit - Main Component
   *
   * Unified audit dashboard with 7 tabs:
   * Overview / Tokens / CleanCode / Quality / Gaps / Remediation / Schedule
   *
   * Architecture: Hexagonal (ports + adapters)
   * Pattern: Lazy-loaded panels with state management
   */
  import type { EventBus } from '../../ipc/types';
  import type { Component } from 'svelte';
  import { onDestroy, onMount } from 'svelte';
  import { SettingsService } from '../../services/SettingsService';

  import {
    AUDIT_TABS,
    type AuditTabId,
    type AuditRunState,
    PANEL_LOADERS,
    restoreSavedTab,
    saveActiveTab,
    DEFAULT_SCOPE,
    DEFAULT_OPTIONS
  } from './domain/audit-model';
  import type { AuditProgress } from './domain/types';
  import { AuditOrchestrator } from './domain/AuditOrchestrator';
  import {
    TokenAdapter,
    CleanCodeAdapter,
    LLMAdapter,
    SchedulerAdapter,
    StorageAdapter,
    QualityAdapter,
    SecurityAdapter
  } from './adapters/index';

  interface Props { bus: EventBus; windowId?: string; }
  const { bus, windowId: _windowId }: Props = $props();

  // Theme
  let theme = $state<'light' | 'dark'>(
    (SettingsService.getSync('theme') as 'light' | 'dark' | null) ?? 'light'
  );

  // Active tab
  let activeTab = $state<AuditTabId>(restoreSavedTab());
  $effect(() => { saveActiveTab(activeTab); });

  // Audit state
  let runState = $state<AuditRunState>({
    runId: null,
    status: 'idle',
    progress: null,
    healthScore: null,
    findings: [],
    llmAnalysis: null,
    qualityData: null,
    error: null
  });

  // Orchestrator (initialized on mount)
  let orchestrator = $state<AuditOrchestrator | null>(null);

  type PanelModule = { default: unknown };
  const panelCache = new Map<string, Promise<PanelModule>>();

  // Dynamic audit panels do not share a single prop contract; this helper intentionally erases that boundary.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function resolvePanelComponent(mod: PanelModule): Component<any> | null {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return mod.default as Component<any> | null;
  }

  const loadPanel = (id: string) => {
    if (!panelCache.has(id)) {
      const loader = PANEL_LOADERS[id];
      if (loader) {
        panelCache.set(id, loader());
      } else {
        panelCache.set(id, Promise.resolve({ default: null }));
      }
    }
    const panel = panelCache.get(id);
    if (!panel) {
      throw new Error(`Missing panel loader for ${id}`);
    }
    return panel;
  };

  // Current panel promise
  const panelPromise = $derived(loadPanel(activeTab));

  // Subscribe to theme changes
  let unsubTheme = () => {};

  // Initialize orchestrator
  onMount(async () => {
    unsubTheme = bus.on('theme:change', (ev: { mode: 'light' | 'dark' }) => {
      theme = ev.mode;
    });

    // Create adapters
    const tokenAdapter = new TokenAdapter();
    const cleanCodeAdapter = new CleanCodeAdapter();
    const llmAdapter = new LLMAdapter();
    const schedulerAdapter = new SchedulerAdapter();
    const storageAdapter = new StorageAdapter();
    const qualityAdapter = new QualityAdapter();
    const securityAdapter = new SecurityAdapter();

    // Create orchestrator with all 7 ports
    orchestrator = new AuditOrchestrator(
      tokenAdapter,
      cleanCodeAdapter,
      llmAdapter,
      schedulerAdapter,
      storageAdapter,
      qualityAdapter,
      securityAdapter
    );

    // Subscribe to orchestrator progress
    orchestrator.onProgress((progress: AuditProgress) => {
      runState.progress = progress;
      runState.status = progress.phase === 'complete' ? 'completed' :
                        progress.phase === 'error' ? 'failed' : 'running';
    });

    // Load last report for immediate display (best-effort, first run has no reports)
    try {
      const lastReport = await orchestrator.loadLastReport();
      if (lastReport?.healthScore) {
        runState = {
          runId: lastReport.runId ?? null,
          status: 'completed',
          progress: null,
          healthScore: lastReport.healthScore,
          findings: lastReport.findings ?? [],
          llmAnalysis: lastReport.llmAnalysis ?? null,
          qualityData: lastReport.qualityData ?? null,
          error: null
        };
      }
    } catch {
      // First run — no previous reports available
    }
  });

  onDestroy(() => {
    unsubTheme();
  });

  // Run audit action
  async function runAudit(llmAnalysis: boolean = false) {
    if (!orchestrator || runState.status === 'running') return;

    runState = {
      runId: null,
      status: 'pending',
      progress: null,
      healthScore: null,
      findings: [],
      llmAnalysis: null,
      qualityData: null,
      error: null
    };

    try {
      const options = { ...DEFAULT_OPTIONS, llmAnalysis };
      const result = await orchestrator.runAudit(DEFAULT_SCOPE, options);

      runState = {
        runId: result.runId,
        status: result.status,
        progress: {
          runId: result.runId,
          phase: 'complete',
          progress: 100,
          message: 'Audit completed',
          timestamp: result.timestamp
        },
        healthScore: result.healthScore ?? null,
        findings: result.findings,
        llmAnalysis: result.llmAnalysis ?? null,
        qualityData: result.qualityData ?? null,
        error: result.error ?? null
      };
    } catch (err) {
      runState.error = err instanceof Error ? err.message : 'Unknown error';
      runState.status = 'failed';
    }
  }

  // Quick refresh (no LLM)
  async function quickRefresh() {
    await runAudit(false);
  }

  // Deep analysis (with LLM)
  async function deepAnalysis() {
    await runAudit(true);
  }
</script>

<div class="mais-audit" data-theme={theme} aria-label="MAIS+ Audit Dashboard">
  <a href="#audit-main" class="skip-link">Skip to main content</a>

  <!-- Header -->
  <header class="audit-header">
    <div class="header-left">
      <h1 class="title">MAIS Audit</h1>
      <span class="status-badge" class:running={runState.status === 'running'} class:idle={runState.status === 'idle'}>
        {runState.status === 'running' ? `Running: ${runState.progress?.phase ?? '...'}` : runState.status}
      </span>
    </div>
    <div class="header-actions">
      <button
        class="btn-secondary"
        onclick={quickRefresh}
        disabled={runState.status === 'running'}
        aria-label="Quick refresh"
      >
        Quick Refresh
      </button>
      <button
        class="btn-primary"
        onclick={deepAnalysis}
        disabled={runState.status === 'running'}
        aria-label="Deep analysis with LLM"
      >
        Deep Analysis
      </button>
    </div>
  </header>

  <!-- Progress bar (visible when running) -->
  {#if runState.status === 'running' && runState.progress}
    <div class="progress-bar-container">
      <div class="progress-bar">
        <div
          class="progress-fill"
          style="width: {runState.progress.progress}%"
        ></div>
      </div>
      <span class="progress-text">{runState.progress.message}</span>
    </div>
  {/if}

  <!-- Tab navigation -->
  <div class="audit-tabs" role="tablist" aria-label="Audit sections">
    {#each AUDIT_TABS as tab}
      <button
        role="tab"
        aria-selected={activeTab === tab.id}
        aria-controls={`panel-${tab.id}`}
        class="tab-btn"
        class:active={activeTab === tab.id}
        onclick={() => { activeTab = tab.id; }}
      >
        {tab.label}
      </button>
    {/each}
  </div>

  <!-- Main content -->
  <main id="audit-main" class="audit-content" aria-live="polite">
    <section id={`panel-${activeTab}`}>
    {#await panelPromise}
      <div class="skeleton">
        <div class="skeleton-line"></div>
        <div class="skeleton-line short"></div>
      </div>
    {:then mod}
      {@const PanelComponent = resolvePanelComponent(mod)}
      {#if PanelComponent}
        <PanelComponent {bus} {runState} {orchestrator} />
      {:else}
        <div class="empty-state">
          Panel not found
        </div>
      {/if}
    {:catch err}
      <div class="error-state">
        Failed to load panel: {err.message}
      </div>
    {/await}
    </section>
  </main>
</div>

<style>
  @import './mais-audit.css';
</style>
