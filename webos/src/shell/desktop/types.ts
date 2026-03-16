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

export interface DesktopContextMenuTarget {
  type: 'background' | 'icon';
  appId?: string;
  x: number;
  y: number;
}

export interface DragState {
  isDragging: boolean;
  iconId: string | null;
  startX: number;
  startY: number;
  offsetX: number;
  offsetY: number;
  currentX: number;
  currentY: number;
}

export interface DesktopIconState {
  id: string;
  appId: string;
  label: string;
  icon: string;
  x: number;
  y: number;
  isDragging: boolean;
  isSelected: boolean;
}

export interface DesktopContextMenuDeps {
  createFile: (name: string, x: number, y: number) => void;
  createFolder: (name: string, x: number, y: number) => void;
  organizeIcons: () => void;
  refreshDesktop: () => void;
  openPreferences: () => void;
  openApp: (appId: string) => void;
  copyPath: (appId: string, full: boolean) => void;
  renameIcon: (appId: string, newName: string) => void;
  removeIcon: (appId: string) => void;
  showProperties: (appId: string) => void;
}

export const DEFAULT_DESKTOP_CONFIG: DesktopConfig = {
  iconPositions: [],
  autoArrange: false,
  snapToGrid: true,
  gridSize: 16,
};
