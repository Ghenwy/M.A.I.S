export type WindowState = 'normal' | 'minimized' | 'maximized' | 'fullscreen' | 'closing';

export interface WindowBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface WindowRecord {
  id: string;
  appId: string;
  title: string;
  state: WindowState;
  bounds: WindowBounds;
  prevBounds?: WindowBounds;
  zIndex: number;
  isResizable: boolean;
  isDraggable: boolean;
  minWidth: number;
  minHeight: number;
  maxWidth?: number;
  maxHeight?: number;
  element: HTMLElement;
  createdAt: number;
  focusedAt: number;
}

export interface WMState {
  windows: Map<string, WindowRecord>;
  focusedWindowId: string | null;
  windowOrder: string[];
  nextZIndex: number;
}

export interface ZIndexLayers {
  BASE: 100;
  WINDOW: 1000;
  OVERLAY: 5000;
  MODAL: 8000;
  TOAST: 9000;
  CURSOR: 9999;
}

export const Z_LAYERS: ZIndexLayers = {
  BASE: 100,
  WINDOW: 1000,
  OVERLAY: 5000,
  MODAL: 8000,
  TOAST: 9000,
  CURSOR: 9999,
} as const;

export interface ResizeHandle {
  position: 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';
  cursor: string;
}

export interface DragState {
  isDragging: boolean;
  windowId: string | null;
  startX: number;
  startY: number;
  offsetX: number;
  offsetY: number;
}

export interface ResizeState {
  isResizing: boolean;
  windowId: string | null;
  handle: ResizeHandle['position'] | null;
  startX: number;
  startY: number;
  startBounds: WindowBounds | null;
}
