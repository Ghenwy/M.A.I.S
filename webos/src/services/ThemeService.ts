import { bus } from '../ipc/EventBus';
import { SettingsService } from './SettingsService';

export function applyGlobalTheme(mode: 'light' | 'dark'): void {
  // Step 1: DOM
  document.documentElement.classList.remove('theme-light', 'theme-dark');
  document.documentElement.classList.add(`theme-${mode}`);
  document.documentElement.setAttribute('data-theme', mode);
  // Step 2: Bus
  bus.emit('theme:change', { mode });
  // Step 3: Persist
  SettingsService.set('theme', mode).catch((err: unknown) => {
    console.warn('[ThemeService] Failed to persist theme:', err);
  });
}
