import { bus } from '../ipc/EventBus';
import { SettingsService } from './SettingsService';

export function applyGlobalTheme(mode: 'light' | 'dark'): void {
  // Step 1: DOM — 'dark' is the canonical class used in tokens.css selectors.
  document.documentElement.classList.toggle('dark', mode === 'dark');
  document.documentElement.setAttribute('data-theme', mode);
  // Step 2: Bus
  bus.emit('theme:change', { mode });
  // Step 3: Persist
  SettingsService.set('theme', mode).catch((err: unknown) => {
    console.warn('[ThemeService] Failed to persist theme:', err);
  });
}
