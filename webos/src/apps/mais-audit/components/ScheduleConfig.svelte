<script lang="ts">
  /**
   * ScheduleConfig - Audit scheduler configuration panel
   *
   * Configure scheduled audits (daily/weekly/monthly).
   * Persists via StoragePort + SettingsService.
   */
  import type { EventBus } from '../../../ipc/types';
  import type { AuditRunState, AuditOrchestrator } from '../domain/audit-model';
  import type { ScheduleConfig as ScheduleConfigType } from '../domain/types';
  import { onMount, onDestroy } from 'svelte';
  import { fetchWithCsrf } from '../../../services/CsrfService';

  interface Props {
    bus: EventBus;
    runState: AuditRunState;
    orchestrator: AuditOrchestrator | null;
  }
  const { bus: _bus, runState: _runState, orchestrator }: Props = $props();

  // Schedule config state
  let config = $state<ScheduleConfigType>({
    enabled: false,
    interval: 'daily',
    time: '09:00',
    scope: { type: 'webos', paths: ['webos/src'] },
    options: {
      deepAnalysis: false,
      llmAnalysis: false,
      generateReport: true,
      format: 'json'
    }
  });

  let loading = $state(true);
  let saving = $state(false);
  let saved = $state(false);
  let panelError = $state<string | null>(null);
  let savedTimerId: ReturnType<typeof setTimeout> | null = null;

  // Load config on mount
  onMount(async () => {
    await loadConfig();
  });

  // Cleanup pending timers on destroy
  onDestroy(() => {
    if (savedTimerId !== null) {
      clearTimeout(savedTimerId);
      savedTimerId = null;
    }
  });

  async function loadConfig() {
    loading = true;
    panelError = null;
    try {
      const res = await fetchWithCsrf('/api/audit/scheduler/status');
      if (res.ok) {
        const data = await res.json();
        if (data.data) {
          config = {
            ...config,
            enabled: data.data.enabled ?? false,
            interval: data.data.interval ?? 'daily'
          };
        }
      }
    } catch (err) {
      panelError = err instanceof Error
        ? err.message
        : 'Failed to load scheduler configuration';
    } finally {
      loading = false;
    }
  }

  async function saveConfig() {
    saving = true;
    panelError = null;
    try {
      const res = await fetchWithCsrf('/api/audit/scheduler/config', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      });

      if (res.ok) {
        saved = true;
        if (savedTimerId !== null) {
          clearTimeout(savedTimerId);
        }
        savedTimerId = setTimeout(() => {
          saved = false;
          savedTimerId = null;
        }, 2000);
      } else {
        panelError = `Failed to save configuration (HTTP ${res.status})`;
      }
    } catch (err) {
      panelError = err instanceof Error
        ? err.message
        : 'Failed to save configuration';
    } finally {
      saving = false;
    }
  }

  async function triggerRunNow() {
    if (!orchestrator) return;
    panelError = null;
    try {
      await orchestrator.runNow();
    } catch (err) {
      panelError = err instanceof Error
        ? err.message
        : 'Failed to trigger audit run';
    }
  }

  // Scope presets
  const scopePresets = [
    { label: 'WebOS', value: { type: 'webos' as const, paths: ['webos/src'] } },
    { label: 'MAIS Framework', value: { type: 'mais' as const, paths: ['.claude/'] } },
    { label: 'Full Project', value: { type: 'full' as const, paths: ['.'] } }
  ];

  let selectedPreset = $state(0);
</script>

<div class="schedule-config">
  {#if loading}
    <div class="loading-state">Loading configuration...</div>
  {:else if panelError && !config.enabled && !saved}
    <div class="error-state" role="alert">
      <p>{panelError}</p>
      <button onclick={loadConfig}>Retry</button>
    </div>
  {:else}
    <!-- Enable/Disable -->
    <section class="section">
      <div class="toggle-row">
        <div class="toggle-info">
          <h3>Scheduled Audits</h3>
          <p>Run audits automatically on a schedule</p>
        </div>
        <label class="toggle">
          <input type="checkbox" bind:checked={config.enabled} />
          <span class="toggle-slider"></span>
        </label>
      </div>
    </section>

    {#if panelError}
      <div class="inline-error" role="alert">
        {panelError}
      </div>
    {/if}

    <!-- Interval -->
    <section class="section">
      <h3>Frequency</h3>
      <div class="interval-options">
        <label class="interval-option" class:selected={config.interval === 'daily'}>
          <input type="radio" name="interval" value="daily" bind:group={config.interval} />
          <span class="option-icon">📅</span>
          <span class="option-label">Daily</span>
          <span class="option-desc">Run once per day</span>
        </label>
        <label class="interval-option" class:selected={config.interval === 'weekly'}>
          <input type="radio" name="interval" value="weekly" bind:group={config.interval} />
          <span class="option-icon">📆</span>
          <span class="option-label">Weekly</span>
          <span class="option-desc">Run once per week</span>
        </label>
        <label class="interval-option" class:selected={config.interval === 'monthly'}>
          <input type="radio" name="interval" value="monthly" bind:group={config.interval} />
          <span class="option-icon">🗓️</span>
          <span class="option-label">Monthly</span>
          <span class="option-desc">Run once per month</span>
        </label>
      </div>
    </section>

    <!-- Time -->
    <section class="section">
      <h3>Run Time</h3>
      <div class="time-picker">
        <input type="time" bind:value={config.time} class="time-input" />
        <span class="time-hint">Schedule audits for off-peak hours</span>
      </div>
    </section>

    <!-- Scope -->
    <section class="section">
      <h3>Audit Scope</h3>
      <div class="scope-presets">
        {#each scopePresets as preset, i}
          <button
            class="preset-btn"
            class:selected={selectedPreset === i}
            onclick={() => {
              selectedPreset = i;
              config.scope = preset.value;
            }}
          >
            {preset.label}
          </button>
        {/each}
      </div>
      <div class="scope-paths">
        <p class="scope-paths-label">Paths to audit:</p>
        {#each config.scope.paths as _path, i}
          <input
            type="text"
            id={`scope-path-${i}`}
            bind:value={config.scope.paths[i]}
            class="path-input"
            placeholder="Enter path..."
          />
        {/each}
      </div>
    </section>

    <!-- Options -->
    <section class="section">
      <h3>Audit Options</h3>
      <div class="options-grid">
        <label class="option-toggle">
          <input type="checkbox" bind:checked={config.options.deepAnalysis} />
          <span>Deep Analysis</span>
        </label>
        <label class="option-toggle">
          <input type="checkbox" bind:checked={config.options.llmAnalysis} />
          <span>LLM Gap Detection</span>
        </label>
        <label class="option-toggle">
          <input type="checkbox" bind:checked={config.options.generateReport} />
          <span>Generate Report</span>
        </label>
      </div>
      <div class="format-select">
        <label for="report-format-select">Report Format:</label>
        <select id="report-format-select" bind:value={config.options.format}>
          <option value="json">JSON</option>
          <option value="markdown">Markdown</option>
          <option value="html">HTML</option>
        </select>
      </div>
    </section>

    <!-- Actions -->
    <section class="section actions">
      <button class="btn-primary" onclick={saveConfig} disabled={saving}>
        {saving ? 'Saving...' : saved ? 'Saved ✓' : 'Save Configuration'}
      </button>
      <button class="btn-secondary" onclick={triggerRunNow} disabled={!orchestrator}>
        Run Now
      </button>
    </section>
  {/if}
</div>

<style>
  .schedule-config {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .loading-state {
    padding: 32px;
    text-align: center;
    color: var(--mais-text-dim);
  }

  .error-state {
    padding: 32px;
    text-align: center;
    color: var(--mais-error);
  }

  .error-state button {
    margin-top: 12px;
    padding: 8px 16px;
    border-radius: 6px;
    border: 1px solid var(--mais-border);
    background: var(--mais-bg-elevated);
    color: var(--mais-text);
    cursor: pointer;
  }

  .inline-error {
    padding: 12px 16px;
    background: var(--os-wash-error);
    border: 1px solid var(--os-error);
    border-radius: 8px;
    color: var(--mais-error);
    font-size: 0.875rem;
  }

  .section {
    background: var(--mais-bg-elevated);
    border: 1px solid var(--mais-border);
    border-radius: 8px;
    padding: 16px;
  }

  .section h3 {
    font-size: 0.875rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--mais-text-dim);
    margin: 0 0 12px 0;
  }

  .toggle-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .toggle-info h3 {
    margin: 0;
    font-size: 1rem;
    text-transform: none;
    letter-spacing: normal;
    color: var(--mais-text);
  }

  .toggle-info p {
    margin: 4px 0 0 0;
    font-size: 0.8125rem;
    color: var(--mais-text-dim);
  }

  .toggle {
    position: relative;
    width: 48px;
    height: 28px;
  }

  .toggle input {
    opacity: 0;
    width: 0;
    height: 0;
  }

  .toggle-slider {
    position: absolute;
    inset: 0;
    background: var(--mais-border);
    border-radius: 14px;
    cursor: pointer;
    transition: background 0.2s;
  }

  .toggle-slider::before {
    content: '';
    position: absolute;
    width: 22px;
    height: 22px;
    left: 3px;
    bottom: 3px;
    background: white;
    border-radius: 50%;
    transition: transform 0.2s;
  }

  .toggle input:checked + .toggle-slider {
    background: var(--mais-accent);
  }

  .toggle input:checked + .toggle-slider::before {
    transform: translateX(20px);
  }

  .interval-options {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 12px;
  }

  .interval-option {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 16px;
    background: var(--mais-bg);
    border: 2px solid var(--mais-border);
    border-radius: 8px;
    cursor: pointer;
    transition: all 0.15s;
  }

  .interval-option.selected {
    border-color: var(--mais-accent);
    background: rgba(30, 144, 255, 0.05);
  }

  .interval-option input {
    display: none;
  }

  .option-icon {
    font-size: 1.5rem;
    margin-bottom: 8px;
  }

  .option-label {
    font-weight: 600;
    font-size: 0.875rem;
  }

  .option-desc {
    font-size: 0.75rem;
    color: var(--mais-text-mute);
    margin-top: 4px;
  }

  .time-picker {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .time-input {
    padding: 12px;
    font-size: 1.25rem;
    border: 1px solid var(--mais-border);
    border-radius: 6px;
    background: var(--mais-bg);
    color: var(--mais-text);
    width: fit-content;
  }

  .time-hint {
    font-size: 0.75rem;
    color: var(--mais-text-mute);
  }

  .scope-presets {
    display: flex;
    gap: 8px;
    margin-bottom: 12px;
  }

  .preset-btn {
    padding: 8px 16px;
    background: var(--mais-bg);
    border: 1px solid var(--mais-border);
    border-radius: 6px;
    font-size: 0.875rem;
    cursor: pointer;
    transition: all 0.15s;
  }

  .preset-btn.selected {
    background: var(--mais-accent);
    color: white;
    border-color: var(--mais-accent);
  }

  .scope-paths {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .scope-paths-label {
    font-size: 0.75rem;
    color: var(--mais-text-dim);
  }

  .path-input {
    padding: 10px 12px;
    border: 1px solid var(--mais-border);
    border-radius: 6px;
    background: var(--mais-bg);
    color: var(--mais-text);
    font-size: 0.875rem;
  }

  .options-grid {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .option-toggle {
    display: flex;
    align-items: center;
    gap: 12px;
    cursor: pointer;
  }

  .option-toggle input {
    width: 18px;
    height: 18px;
    accent-color: var(--mais-accent);
  }

  .format-select {
    margin-top: 12px;
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .format-select label {
    font-size: 0.875rem;
    color: var(--mais-text-dim);
  }

  .format-select select {
    padding: 8px 12px;
    border: 1px solid var(--mais-border);
    border-radius: 6px;
    background: var(--mais-bg);
    color: var(--mais-text);
  }

  .actions {
    display: flex;
    gap: 12px;
  }

  .btn-primary, .btn-secondary {
    padding: 12px 24px;
    border-radius: 6px;
    font-size: 0.875rem;
    font-weight: 500;
    cursor: pointer;
    border: none;
    transition: all 0.15s;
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

  button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
</style>
