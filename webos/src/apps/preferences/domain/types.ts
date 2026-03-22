/**
 * Domain types for Preferences app
 * Hexagonal architecture - pure TypeScript, no framework dependencies
 */

/**
 * Preference tabs
 */
export type Tab = 'appearance' | 'about';

/**
 * Theme modes
 */
export type ThemeMode = 'light' | 'dark';

/**
 * Dock positions
 */
export type DockPosition = 'bottom' | 'left' | 'right';

/**
 * System information from /api/system/info
 */
export interface SystemInfo {
  hostname: string;
  platform: string;
  arch: string;
  release: string;
  user: string;
  homeDir: string;
  cpuCores: number;
  totalMemory: number;
}

/**
 * Theme preference data
 */
export interface ThemePreference {
  mode: ThemeMode;
  selected: boolean;
}

/**
 * Theme display data for UI
 */
export interface ThemeDisplay {
  mode: ThemeMode;
  label: string;
  selected: boolean;
}

/**
 * Font size preference
 */
export interface FontSizePreference {
  value: number;
  min: number;
  max: number;
  step: number;
}

/**
 * Sound preference
 */
export interface SoundPreference {
  enabled: boolean;
  volume: number;
  min: number;
  max: number;
  step: number;
}

/**
 * Dock position display data
 */
export interface DockPositionDisplay {
  position: DockPosition;
  label: string;
  selected: boolean;
}

/**
 * Info row for About tab
 */
export interface InfoRow {
  label: string;
  value: string;
  mono?: boolean;
}

/**
 * Section data for About tab
 */
export interface AboutSection {
  title: string;
  rows: InfoRow[];
}

/**
 * System info section builder
 */
export function buildSystemInfoSection(info: SystemInfo): AboutSection {
  return {
    title: 'System',
    rows: [
      { label: 'User', value: `${info.user}@${info.hostname}` },
      { label: 'Platform', value: `${info.platform} / ${info.arch}` },
      { label: 'Kernel', value: info.release },
      { label: 'CPU cores', value: info.cpuCores.toString() },
      { label: 'RAM', value: formatBytes(info.totalMemory) },
      { label: 'Home', value: info.homeDir, mono: true },
    ],
  };
}

/**
 * WebOS info section (static)
 */
export function buildWebOSInfoSection(): AboutSection {
  return {
    title: 'MAIS WebOS',
    rows: [
      { label: 'Version', value: '1.0.0' },
      { label: 'Stack', value: 'Svelte 5 · Vite · xterm.js · node-pty' },
      { label: 'User data', value: 'webos/user-data/', mono: true },
    ],
  };
}

/**
 * Format bytes to GB
 */
export function formatBytes(bytes: number): string {
  return `${Math.round(bytes / (1024 * 1024 * 1024))} GB`;
}

/**
 * Theme display data builder
 */
export function buildThemeDisplay(currentMode: ThemeMode): ThemeDisplay[] {
  return [
    { mode: 'light', label: 'Light', selected: currentMode === 'light' },
    { mode: 'dark', label: 'Dark', selected: currentMode === 'dark' },
  ];
}

/**
 * Dock position display data builder
 */
export function buildDockPositionDisplay(currentPos: DockPosition): DockPositionDisplay[] {
  return [
    { position: 'bottom', label: 'Bottom', selected: currentPos === 'bottom' },
    { position: 'left', label: 'Left', selected: currentPos === 'left' },
    { position: 'right', label: 'Right', selected: currentPos === 'right' },
  ];
}
