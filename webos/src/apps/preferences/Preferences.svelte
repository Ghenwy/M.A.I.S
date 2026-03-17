<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { SettingsService, type OSSettings } from '../../services/SettingsService';
  import type { EventBus } from '../../ipc/types';
  import { PreferenceMapper } from './domain/PreferenceMapper';
  import type { Tab, SystemInfo, AboutSection, ThemeDisplay, DockPositionDisplay } from './domain/types';
  import PreferenceSection from './components/PreferenceSection.svelte';
  import ThemeCard from './components/ThemeCard.svelte';
  import SliderRow from './components/SliderRow.svelte';
  import InfoList from './components/InfoList.svelte';
  import './preferences.css';

  interface Props {
    bus: EventBus;
  }

  const { bus }: Props = $props();

  // State
  let activeTab: Tab = $state('appearance');
  let settings: OSSettings = $state(SettingsService.getAllSync());
  let systemInfo: SystemInfo | null = $state(null);
  let aboutSections: AboutSection[] = $state([]);
  let themeDisplays: ThemeDisplay[] = $state([]);
  let dockDisplays: DockPositionDisplay[] = $state([]);
  let unsubscribe: (() => void) | null = null;
  let fontSizeDebounce: ReturnType<typeof setTimeout> | null = null;
  let soundVolumeDebounce: ReturnType<typeof setTimeout> | null = null;

  // Lifecycle
  onMount(() => {
    unsubscribe = SettingsService.subscribe((s) => {
      settings = s;
      updateDisplays();
    });
    fetchSystemInfo();
    updateDisplays();
  });

  onDestroy(() => {
    unsubscribe?.();
  });

  async function fetchSystemInfo() {
    try {
      const res = await fetch('/api/system/info', { signal: AbortSignal.timeout(3000) });
      const json = await res.json();
      if (json.ok && json.data) {
        systemInfo = json.data as SystemInfo;
        aboutSections = PreferenceMapper.mapSystemInfo(systemInfo);
      }
    } catch {
      aboutSections = PreferenceMapper.mapSystemInfo(null);
    }
  }

  function updateDisplays() {
    themeDisplays = PreferenceMapper.mapThemes(settings.theme);
    dockDisplays = PreferenceMapper.mapDockPositions(settings.dockPosition);
  }

  // Actions
  async function setTheme(mode: 'light' | 'dark') {
    document.documentElement.classList.toggle('dark', mode === 'dark');
    document.documentElement.setAttribute('data-theme', mode);
    bus.emit('theme:change', { mode });
    await SettingsService.set('theme', mode);
  }

  function onFontSizeInput(value: number) {
    if (fontSizeDebounce) clearTimeout(fontSizeDebounce);
    fontSizeDebounce = setTimeout(() => SettingsService.set('fontSize', value).catch(() => {}), 300);
  }

  async function toggleSound() {
    await SettingsService.set('soundEnabled', !(settings.soundEnabled ?? true));
  }

  function onSoundVolumeInput(value: number) {
    if (soundVolumeDebounce) clearTimeout(soundVolumeDebounce);
    soundVolumeDebounce = setTimeout(() => SettingsService.set('soundVolume', value).catch(() => {}), 300);
  }

  async function setDockPosition(pos: 'bottom' | 'left' | 'right') {
    await SettingsService.set('dockPosition', pos);
    bus.emit('dock:position:change', { position: pos });
  }
</script>

<div class="preferences">
  <div class="tabs" role="tablist">
    <button role="tab" aria-selected={activeTab === 'appearance'} class="tab-btn" class:active={activeTab === 'appearance'} onclick={() => activeTab = 'appearance'}>Appearance</button>
    <button role="tab" aria-selected={activeTab === 'about'} class="tab-btn" class:active={activeTab === 'about'} onclick={() => activeTab = 'about'}>About</button>
  </div>

  <div class="content">
    {#if activeTab === 'appearance'}
      <PreferenceSection title="Theme">
        <div class="theme-row">{#each themeDisplays as theme}<ThemeCard {theme} onSelect={setTheme} />{/each}</div>
      </PreferenceSection>

      <PreferenceSection title="Terminal Font Size">
        <SliderRow min={11} max={18} step={1} value={settings.fontSize} unit="px" onInput={onFontSizeInput} />
      </PreferenceSection>

      <PreferenceSection title="Sound">
        <div class="slider-row">
          <button class="dock-btn" class:selected={settings.soundEnabled} onclick={toggleSound} aria-pressed={settings.soundEnabled}>{settings.soundEnabled ? 'On' : 'Off'}</button>
          <SliderRow min={0} max={100} step={1} value={settings.soundVolume} unit="%" disabled={!settings.soundEnabled} onInput={onSoundVolumeInput} />
        </div>
      </PreferenceSection>

      <div class="section">
        <h3 class="section-title">Dock Position <span class="badge-todo">Pending refactor</span></h3>
        <div class="dock-row">{#each dockDisplays as dock}<button class="dock-btn" class:selected={dock.selected} onclick={() => setDockPosition(dock.position)} aria-pressed={dock.selected}>{dock.label}</button>{/each}</div>
        <p class="hint">Dock repositioning requires a UI update — setting is saved and will take effect in a future release.</p>
      </div>
    {/if}

    {#if activeTab === 'about'}
      {#each aboutSections as section}<PreferenceSection title={section.title}><InfoList rows={section.rows} /></PreferenceSection>{/each}
    {/if}
  </div>
</div>

<style>
  .preferences { display: flex; flex-direction: column; height: 100%; background: var(--os-surface-base); color: var(--os-text-primary); font-family: var(--os-font-ui); overflow: hidden; }
  .section { display: flex; flex-direction: column; gap: var(--os-space-3); }
  .section-title { margin: 0; font-size: var(--os-text-xs); font-weight: var(--os-weight-semibold); text-transform: uppercase; letter-spacing: 0.08em; color: var(--os-text-secondary); display: flex; align-items: center; gap: var(--os-space-2); }
  .badge-todo { font-size: 10px; font-weight: var(--os-weight-medium); text-transform: none; letter-spacing: 0; background: var(--os-warning-subtle, rgba(255, 165, 0, 0.12)); color: var(--os-warning, #e6a817); border: 1px solid currentColor; border-radius: var(--os-radius-sm); padding: 1px 6px; }
  .hint { margin: 0; font-size: var(--os-text-xs); color: var(--os-text-muted); line-height: 1.5; }
  .slider-row { display: flex; align-items: center; gap: var(--os-space-3); }
</style>
