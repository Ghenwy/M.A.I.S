/**
 * PreferenceMapper - Maps settings to UI display data
 * Hexagonal architecture - domain layer
 */

import type {
  SystemInfo,
  AboutSection,
  ThemeDisplay,
  DockPositionDisplay,
  FontSizePreference,
  SoundPreference,
} from './types';
import {
  buildSystemInfoSection,
  buildWebOSInfoSection,
  buildThemeDisplay,
  buildDockPositionDisplay,
  formatBytes,
} from './types';

/**
 * Mapper class - converts raw settings to UI-friendly display data
 */
export class PreferenceMapper {
  /**
   * Map system info to About section
   */
  static mapSystemInfo(info: SystemInfo | null): AboutSection[] {
    if (!info) {
      return [{
        title: 'System',
        rows: [{ label: 'Status', value: 'Loading system information…' }],
      }];
    }
    return [buildSystemInfoSection(info), buildWebOSInfoSection()];
  }

  /**
   * Map theme mode to display data
   */
  static mapThemes(currentMode: 'light' | 'dark'): ThemeDisplay[] {
    return buildThemeDisplay(currentMode);
  }

  /**
   * Map dock position to display data
   */
  static mapDockPositions(currentPos: 'bottom' | 'left' | 'right'): DockPositionDisplay[] {
    return buildDockPositionDisplay(currentPos);
  }

  /**
   * Map font size setting to preference data
   */
  static mapFontSize(value: number): FontSizePreference {
    return {
      value,
      min: 11,
      max: 18,
      step: 1,
    };
  }

  /**
   * Map sound settings to preference data
   */
  static mapSound(enabled: boolean | undefined, volume: number | undefined): SoundPreference {
    return {
      enabled: enabled ?? true,
      volume: volume ?? 50,
      min: 0,
      max: 100,
      step: 1,
    };
  }

  /**
   * Format bytes to human-readable string
   */
  static formatBytes(bytes: number): string {
    return formatBytes(bytes);
  }
}
