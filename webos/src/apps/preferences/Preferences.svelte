<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { SettingsService, type OSSettings } from '../../services/SettingsService';
  import type { EventBus } from '../../ipc/types';

  interface Props {
    bus: EventBus;
  }

  const { bus }: Props = $props();

  // ── State ────────────────────────────────────────────────────────────────
  type Tab = 'appearance' | 'about';
  let activeTab: Tab = $state('appearance');

  let settings: OSSettings = $state(SettingsService.getAllSync());
  interface SystemInfo {
    hostname: string;
    platform: string;
    arch: string;
    release: string;
    user: string;
    homeDir: string;
    cpuCores: number;
    totalMemory: number;
  }
  let systemInfo: SystemInfo | null = $state(null);

  let unsubscribe: (() => void) | null = null;

  // ── Lifecycle ────────────────────────────────────────────────────────────
  onMount(() => {
    unsubscribe = SettingsService.subscribe((s) => { settings = s; });
    fetchSystemInfo();
  });

  onDestroy(() => {
    unsubscribe?.();
  });

  async function fetchSystemInfo() {
    try {
      const res = await fetch('/api/system/info', { signal: AbortSignal.timeout(3000) });
      const json = await res.json();
      if (json.ok && json.data) systemInfo = json.data as SystemInfo;
    } catch { /* server unavailable */ }
  }

  // ── Theme ────────────────────────────────────────────────────────────────
  async function setTheme(mode: 'light' | 'dark') {
    document.documentElement.classList.toggle('dark', mode === 'dark');
    document.documentElement.setAttribute('data-theme', mode);
    bus.emit('theme:change', { mode });
    await SettingsService.set('theme', mode);
  }

  // ── Font size ────────────────────────────────────────────────────────────
  let fontSizeDebounce: ReturnType<typeof setTimeout> | null = null;

  function onFontSizeInput(e: Event) {
    const val = parseInt((e.target as HTMLInputElement).value, 10);
    if (fontSizeDebounce) clearTimeout(fontSizeDebounce);
    fontSizeDebounce = setTimeout(() => {
      SettingsService.set('fontSize', val).catch(() => {});
    }, 300);
  }

  // ── Sound ────────────────────────────────────────────────────────────────
  let soundVolumeDebounce: ReturnType<typeof setTimeout> | null = null;

  async function toggleSound() {
    const current = settings.soundEnabled ?? true;
    await SettingsService.set('soundEnabled', !current);
  }

  function onSoundVolumeInput(e: Event) {
    const val = parseInt((e.target as HTMLInputElement).value, 10);
    if (soundVolumeDebounce) clearTimeout(soundVolumeDebounce);
    soundVolumeDebounce = setTimeout(() => {
      SettingsService.set('soundVolume', val).catch(() => {});
    }, 300);
  }

  // ── Dock position ────────────────────────────────────────────────────────
  async function setDockPosition(pos: 'bottom' | 'left' | 'right') {
    await SettingsService.set('dockPosition', pos);
    bus.emit('dock:position:change', { position: pos });
  }

  // ── Helpers ──────────────────────────────────────────────────────────────
  function formatBytes(bytes: number): string {
    return `${Math.round(bytes / (1024 * 1024 * 1024))} GB`;
  }
</script>

<div class="preferences">
  <!-- Tabs -->
  <div class="tabs" role="tablist">
    <button
      role="tab"
      aria-selected={activeTab === 'appearance'}
      class="tab-btn"
      class:active={activeTab === 'appearance'}
      onclick={() => activeTab = 'appearance'}
    >
      Appearance
    </button>
    <button
      role="tab"
      aria-selected={activeTab === 'about'}
      class="tab-btn"
      class:active={activeTab === 'about'}
      onclick={() => activeTab = 'about'}
    >
      About
    </button>
  </div>

  <!-- Content -->
  <div class="content">

    <!-- ── Appearance tab ── -->
    {#if activeTab === 'appearance'}
      <div class="section">
        <h3 class="section-title">Theme</h3>
        <div class="theme-row">
          <button
            class="theme-card"
            class:selected={settings.theme === 'light'}
            onclick={() => setTheme('light')}
            aria-pressed={settings.theme === 'light'}
          >
            <div class="theme-preview theme-preview--light">
              <div class="preview-bar"></div>
              <div class="preview-body"></div>
            </div>
            <span class="theme-label">Light</span>
          </button>
          <button
            class="theme-card"
            class:selected={settings.theme === 'dark'}
            onclick={() => setTheme('dark')}
            aria-pressed={settings.theme === 'dark'}
          >
            <div class="theme-preview theme-preview--dark">
              <div class="preview-bar"></div>
              <div class="preview-body"></div>
            </div>
            <span class="theme-label">Dark</span>
          </button>
        </div>
      </div>

      <div class="section">
        <h3 class="section-title">Terminal Font Size</h3>
        <div class="slider-row">
          <span class="slider-label">A</span>
          <input
            type="range"
            min="11"
            max="18"
            step="1"
            value={settings.fontSize}
            oninput={onFontSizeInput}
            aria-label="Terminal font size"
            class="slider"
          />
          <span class="slider-label slider-label--lg">A</span>
          <span class="slider-value">{settings.fontSize}px</span>
        </div>
      </div>

      <div class="section">
        <h3 class="section-title">Sound</h3>
        <div class="slider-row">
          <button
            class="dock-btn"
            class:selected={settings.soundEnabled}
            onclick={toggleSound}
            aria-pressed={settings.soundEnabled}
          >
            {settings.soundEnabled ? 'On' : 'Off'}
          </button>
          <input
            type="range"
            min="0"
            max="100"
            step="1"
            value={settings.soundVolume}
            oninput={onSoundVolumeInput}
            disabled={!settings.soundEnabled}
            aria-label="Sound volume"
            class="slider"
          />
          <span class="slider-value">{settings.soundVolume}%</span>
        </div>
      </div>

      <div class="section">
        <h3 class="section-title">Dock Position <span class="badge-todo">Pending refactor</span></h3>
        <div class="dock-row">
          {#each (['bottom', 'left', 'right'] as const) as pos}
            <button
              class="dock-btn"
              class:selected={settings.dockPosition === pos}
              onclick={() => setDockPosition(pos)}
              aria-pressed={settings.dockPosition === pos}
            >
              {pos.charAt(0).toUpperCase() + pos.slice(1)}
            </button>
          {/each}
        </div>
        <p class="hint">Dock repositioning requires a UI update — setting is saved and will take effect in a future release.</p>
      </div>
    {/if}

    <!-- ── About tab ── -->
    {#if activeTab === 'about'}
      <div class="section">
        <h3 class="section-title">System</h3>
        {#if systemInfo}
          <dl class="info-list">
            <div class="info-row">
              <dt>User</dt>
              <dd>{systemInfo.user}@{systemInfo.hostname}</dd>
            </div>
            <div class="info-row">
              <dt>Platform</dt>
              <dd>{systemInfo.platform} / {systemInfo.arch}</dd>
            </div>
            <div class="info-row">
              <dt>Kernel</dt>
              <dd>{systemInfo.release}</dd>
            </div>
            <div class="info-row">
              <dt>CPU cores</dt>
              <dd>{systemInfo.cpuCores}</dd>
            </div>
            <div class="info-row">
              <dt>RAM</dt>
              <dd>{formatBytes(systemInfo.totalMemory)}</dd>
            </div>
            <div class="info-row">
              <dt>Home</dt>
              <dd class="mono">{systemInfo.homeDir}</dd>
            </div>
          </dl>
        {:else}
          <p class="hint">Loading system information…</p>
        {/if}
      </div>

      <div class="section">
        <h3 class="section-title">MAIS WebOS</h3>
        <dl class="info-list">
          <div class="info-row">
            <dt>Version</dt>
            <dd>1.0.0</dd>
          </div>
          <div class="info-row">
            <dt>Stack</dt>
            <dd>Svelte 5 · Vite · xterm.js · node-pty</dd>
          </div>
          <div class="info-row">
            <dt>User data</dt>
            <dd class="mono">webos/user-data/</dd>
          </div>
        </dl>
      </div>
    {/if}

  </div>
</div>

<style>
  .preferences {
    display: flex;
    flex-direction: column;
    height: 100%;
    background: var(--os-surface-base);
    color: var(--os-text-primary);
    font-family: var(--os-font-ui);
    overflow: hidden;
  }

  /* ── Tabs ── */
  .tabs {
    display: flex;
    gap: 2px;
    padding: var(--os-space-2) var(--os-space-4) 0;
    border-bottom: 1px solid var(--os-border-subtle);
    flex-shrink: 0;
  }

  .tab-btn {
    background: transparent;
    border: none;
    border-bottom: 2px solid transparent;
    padding: var(--os-space-2) var(--os-space-3);
    font-family: var(--os-font-ui);
    font-size: var(--os-text-sm);
    font-weight: var(--os-weight-medium);
    color: var(--os-text-secondary);
    cursor: pointer;
    margin-bottom: -1px;
    transition: color var(--os-dur-fast) var(--os-ease-default),
                border-color var(--os-dur-fast) var(--os-ease-default);
  }

  .tab-btn.active {
    color: var(--os-accent);
    border-bottom-color: var(--os-accent);
  }

  /* ── Content ── */
  .content {
    flex: 1;
    overflow-y: auto;
    padding: var(--os-space-4);
    display: flex;
    flex-direction: column;
    gap: var(--os-space-5);
  }

  /* ── Section ── */
  .section {
    display: flex;
    flex-direction: column;
    gap: var(--os-space-3);
  }

  .section-title {
    margin: 0;
    font-size: var(--os-text-xs);
    font-weight: var(--os-weight-semibold);
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--os-text-secondary);
    display: flex;
    align-items: center;
    gap: var(--os-space-2);
  }

  .badge-todo {
    font-size: 10px;
    font-weight: var(--os-weight-medium);
    text-transform: none;
    letter-spacing: 0;
    background: var(--os-warning-subtle, rgba(255,165,0,0.12));
    color: var(--os-warning, #e6a817);
    border: 1px solid currentColor;
    border-radius: var(--os-radius-sm);
    padding: 1px 6px;
  }

  /* ── Theme cards ── */
  .theme-row {
    display: flex;
    gap: var(--os-space-3);
  }

  .theme-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--os-space-2);
    background: transparent;
    border: 2px solid var(--os-border-subtle);
    border-radius: var(--os-radius-md);
    padding: var(--os-space-3);
    cursor: pointer;
    transition: border-color var(--os-dur-fast) var(--os-ease-default);
  }

  .theme-card.selected {
    border-color: var(--os-accent);
  }

  .theme-card:hover:not(.selected) {
    border-color: var(--os-border-default);
  }

  .theme-preview {
    width: 80px;
    height: 50px;
    border-radius: 6px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    border: 1px solid var(--os-border-subtle);
  }

  .theme-preview--light {
    background: var(--mais-gray-100);   /* #F1F3F5 -- replaces #f5f5f7 */
  }

  .theme-preview--dark {
    background: var(--os-terminal-bg);  /* #0B0B2D -- same value, now tokenized */
  }

  .theme-preview--light .preview-bar {
    height: 10px;
    background: rgba(0,0,0,0.07);
  }

  .theme-preview--dark .preview-bar {
    height: 10px;
    background: rgba(255,255,255,0.07);
  }

  .theme-preview--light .preview-body {
    flex: 1;
    background: var(--mais-white);      /* #FFFFFF */
    border-top: 1px solid rgba(0,0,0,0.06);
  }

  .theme-preview--dark .preview-body {
    flex: 1;
    background: var(--mais-navy);       /* #0B0B45 -- replaces #111133 (close enough; true navy) */
    border-top: 1px solid rgba(255,255,255,0.06);
  }

  .theme-label {
    font-size: var(--os-text-xs);
    font-weight: var(--os-weight-medium);
    color: var(--os-text-primary);
  }

  /* ── Font size slider ── */
  .slider-row {
    display: flex;
    align-items: center;
    gap: var(--os-space-3);
  }

  .slider {
    flex: 1;
    accent-color: var(--os-accent);
    cursor: pointer;
  }

  .slider-label {
    font-size: 11px;
    color: var(--os-text-muted);
    font-weight: var(--os-weight-semibold);
    user-select: none;
  }

  .slider-label--lg {
    font-size: 16px;
  }

  .slider-value {
    font-size: var(--os-text-xs);
    font-family: var(--os-font-mono);
    color: var(--os-text-secondary);
    min-width: 32px;
    text-align: right;
  }

  /* ── Dock position ── */
  .dock-row {
    display: flex;
    gap: var(--os-space-2);
  }

  .dock-btn {
    background: var(--os-surface-raised);
    border: 1px solid var(--os-border-subtle);
    border-radius: var(--os-radius-sm);
    padding: var(--os-space-2) var(--os-space-3);
    font-family: var(--os-font-ui);
    font-size: var(--os-text-sm);
    color: var(--os-text-primary);
    cursor: pointer;
    transition: border-color var(--os-dur-fast) var(--os-ease-default),
                background var(--os-dur-fast) var(--os-ease-default);
  }

  .dock-btn.selected {
    border-color: var(--os-accent);
    background: var(--os-accent-subtle);
    color: var(--os-accent);
  }

  .dock-btn:hover:not(.selected) {
    background: var(--os-surface-hover);
  }

  /* ── About info list ── */
  .info-list {
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 0;
    background: var(--os-surface-raised);
    border: 1px solid var(--os-border-subtle);
    border-radius: var(--os-radius-md);
    overflow: hidden;
  }

  .info-row {
    display: flex;
    align-items: baseline;
    padding: var(--os-space-2) var(--os-space-3);
    gap: var(--os-space-3);
    border-bottom: 1px solid var(--os-border-subtle);
  }

  .info-row:last-child {
    border-bottom: none;
  }

  .info-row dt {
    font-size: var(--os-text-xs);
    color: var(--os-text-muted);
    min-width: 80px;
    flex-shrink: 0;
    font-weight: var(--os-weight-medium);
  }

  .info-row dd {
    margin: 0;
    font-size: var(--os-text-sm);
    color: var(--os-text-primary);
    word-break: break-all;
  }

  .mono {
    font-family: var(--os-font-mono);
    /* AP-STY-003 exception: !important overrides the inherited font-size from
     * parent label/input rules. Justified 2026-03-12. */
    font-size: var(--os-text-xs) !important;
  }

  /* ── Hint ── */
  .hint {
    margin: 0;
    font-size: var(--os-text-xs);
    color: var(--os-text-muted);
    line-height: 1.5;
  }

  @media (prefers-reduced-motion: reduce) {
    .pref-tab, .option-btn, .save-btn { transition: none; }
  }
</style>
