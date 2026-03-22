/**
 * Desktop Types - Type definitions for WebOS desktop features
 * @module shell/desktop
 */

export interface DesktopShortcut {
  appId: string;
  label: string;
  icon: string;
}

export interface DesktopIconPosition {
  appId: string;
  x: number;
  y: number;
}

export interface DesktopConfig {
  iconPositions: DesktopIconPosition[];
  autoArrange: boolean;
  snapToGrid: boolean;
  gridSize: number;
}


export const DEFAULT_DESKTOP_CONFIG: DesktopConfig = {
  iconPositions: [],
  autoArrange: false,
  snapToGrid: true,
  gridSize: 16,
};
