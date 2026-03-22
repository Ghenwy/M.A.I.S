/**
 * domain/types.ts — Shared interfaces for Image Viewer
 * Hexagonal architecture: domain layer — pure TypeScript, no framework imports
 */

export interface ImageState {
  path: string;
  url: string;
  loading: boolean;
  error: string;
  naturalWidth: number;
  naturalHeight: number;
}

export interface ViewerState {
  currentIndex: number;
  showInfo: boolean;
  isSlideshow: boolean;
  isFullscreen: boolean;
}

export interface NavigationState {
  hasPrev: boolean;
  hasNext: boolean;
  currentIndex: number;
  totalCount: number;
}

export interface ZoomControls {
  canZoomIn: boolean;
  canZoomOut: boolean;
  zoomPercentage: number;
}
