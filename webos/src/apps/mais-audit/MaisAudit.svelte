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
    WebSocketAdapter,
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
  let orchestrator: AuditOrchestrator | null = null;
  let wsAdapter: WebSocketAdapter | null = null;

  // Panel cache for lazy loading — { default: any } matches Svelte's dynamic component shape
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const panelCache = new Map<string, Promise<{ default: any }>>();

  const loadPanel = (id: string) => {
    if (!panelCache.has(id)) {
      const loader = PANEL_LOADERS[id];
      if (loader) {
        panelCache.set(id, loader());
      } else {
        panelCache.set(id, Promise.resolve({ default: null }));
      }
    }
    return panelCache.get(id)!;
  };

  // Current panel promise
  const panelPromise = $derived(loadPanel(activeTab));

  // Subscribe to theme changes
  const unsubTheme = bus.on('theme:change', (ev: { mode: 'light' | 'dark' }) => {
    theme = ev.mode;
  });

  // Initialize orchestrator
  onMount(async () => {
    // Create adapters
    const tokenAdapter = new TokenAdapter();
    const cleanCodeAdapter = new CleanCodeAdapter();
    const llmAdapter = new LLMAdapter();
    const schedulerAdapter = new SchedulerAdapter();
    const storageAdapter = new StorageAdapter();
    const qualityAdapter = new QualityAdapter();
    const securityAdapter = new SecurityAdapter();
    wsAdapter = new WebSocketAdapter();

    // Connect WebSocket
    try {
      await wsAdapter.connect();
    } catch (err) {
      console.warn('[MaisAudit] WebSocket connection failed, will use polling fallback');
    }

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
    wsAdapter?.disconnect();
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
  <nav class="audit-tabs" role="tablist" aria-label="Audit sections">
    {#each AUDIT_TABS as tab}
      <button
        role="tab"
        aria-selected={activeTab === tab.id}
        aria-controls="panel-{tab.id}"
        class="tab-btn"
        class:active={activeTab === tab.id}
        onclick={() => { activeTab = tab.id; }}
      >
        {tab.label}
      </button>
    {/each}
  </nav>

  <!-- Main content -->
  <main id="audit-main" class="audit-content" role="tabpanel" aria-live="polite">
    {#await panelPromise}
      <div class="skeleton">
        <div class="skeleton-line"></div>
        <div class="skeleton-line short"></div>
      </div>
    {:then mod}
      {#if mod.default}
        <svelte:component
          this={mod.default}
          {bus}
          {runState}
          {orchestrator}
        />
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
  </main>
</div>

<style>
  .mais-audit {
    --mais-bg: rgba(248, 250, 255, 0.97);
    --mais-bg-elevated: rgba(241, 245, 249, 0.96);
    --mais-text: rgba(11, 11, 69, 0.92);
    --mais-text-dim: rgba(11, 11, 69, 0.65);
    --mais-text-mute: rgba(11, 11, 69, 0.50);
    --mais-border: rgba(11, 11, 69, 0.12);
    --mais-border-active: rgba(30, 144, 255, 0.40);
    --mais-accent: #1E90FF;
    --mais-accent-hover: #4169E1;
    --mais-success: #22c55e;
    --mais-warning: #f59e0b;
    --mais-error: #ef4444;
    --mais-shadow: 0 2px 8px rgba(11, 11, 69, 0.08);

    font-family: 'DM Sans', system-ui, sans-serif;
    background: var(--mais-bg);
    color: var(--mais-text);
    height: 100%;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .mais-audit[data-theme="dark"] {
    --mais-bg: rgba(10, 10, 26, 0.95);
    --mais-bg-elevated: rgba(16, 16, 40, 0.92);
    --mais-text: rgba(255, 255, 255, 0.92);
    --mais-text-dim: rgba(255, 255, 255, 0.70);
    --mais-text-mute: rgba(255, 255, 255, 0.50);
    --mais-border: rgba(255, 255, 255, 0.12);
    --mais-border-active: rgba(30, 144, 255, 0.50);
    --mais-shadow: 0 2px 8px rgba(0, 0, 0, 0.30);
  }

  .skip-link {
    position: absolute;
    top: -40px;
    left: 8px;
    background: var(--mais-accent);
    color: white;
    padding: 4px 12px;
    border-radius: 4px;
    font-size: 0.75rem;
    text-decoration: none;
    z-index: var(--z-dropdown);
    transition: top 0.15s;
  }

  .skip-link:focus {
    top: 8px;
  }

  .audit-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 16px;
    background: var(--mais-bg-elevated);
    border-bottom: 1px solid var(--mais-border);
    flex-shrink: 0;
  }

  .header-left {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .title {
    font-size: 1.25rem;
    font-weight: 600;
    margin: 0;
  }

  .status-badge {
    font-size: 0.75rem;
    padding: 4px 8px;
    border-radius: 12px;
    background: var(--mais-border);
    color: var(--mais-text-dim);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .status-badge.running {
    background: rgba(30, 144, 255, 0.15);
    color: var(--mais-accent);
  }

  .header-actions {
    display: flex;
    gap: 8px;
  }

  .btn-primary, .btn-secondary {
    padding: 8px 16px;
    border-radius: 6px;
    font-size: 0.875rem;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.15s;
    border: none;
  }

  .btn-primary {
    background: var(--mais-accent);
    color: white;
  }

  .btn-primary:hover:not(:disabled) {
    background: var(--mais-accent-hover);
  }

  .btn-secondary {
    background: var(--mais-border);
    color: var(--mais-text);
  }

  .btn-secondary:hover:not(:disabled) {
    background: var(--mais-border-active);
  }

  button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .progress-bar-container {
    padding: 8px 16px;
    background: var(--mais-bg-elevated);
    border-bottom: 1px solid var(--mais-border);
    display: flex;
    align-items: center;
    gap: 12px;
    flex-shrink: 0;
  }

  .progress-bar {
    flex: 1;
    height: 6px;
    background: var(--mais-border);
    border-radius: 3px;
    overflow: hidden;
  }

  .progress-fill {
    height: 100%;
    background: var(--mais-accent);
    transition: width 0.3s ease;
  }

  .progress-text {
    font-size: 0.75rem;
    color: var(--mais-text-dim);
    white-space: nowrap;
  }

  .audit-tabs {
    display: flex;
    gap: 2px;
    padding: 0 16px;
    background: var(--mais-bg-elevated);
    border-bottom: 1px solid var(--mais-border);
    flex-shrink: 0;
    overflow-x: auto;
  }

  .tab-btn {
    padding: 12px 16px;
    background: transparent;
    border: none;
    border-bottom: 2px solid transparent;
    color: var(--mais-text-dim);
    font-size: 0.875rem;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.15s;
    white-space: nowrap;
  }

  .tab-btn:hover {
    color: var(--mais-text);
    background: var(--mais-border);
  }

  .tab-btn.active {
    color: var(--mais-accent);
    border-bottom-color: var(--mais-accent);
  }

  .audit-content {
    flex: 1;
    overflow-y: auto;
    padding: 16px;
  }

  .skeleton {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 16px;
  }

  .skeleton-line {
    height: 20px;
    background: var(--mais-border);
    border-radius: 4px;
    animation: pulse 1.5s ease-in-out infinite;
  }

  .skeleton-line.short {
    width: 60%;
  }

  @keyframes pulse {
    0%, 100% { opacity: 0.6; }
    50% { opacity: 1; }
  }

  .empty-state, .error-state {
    padding: 32px;
    text-align: center;
    color: var(--mais-text-dim);
  }

  .error-state {
    color: var(--mais-error);
  }
</style>
