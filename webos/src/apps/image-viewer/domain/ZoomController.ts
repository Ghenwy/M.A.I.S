/**
 * domain/ZoomController.ts — Zoom operations for image viewer
 * Hexagonal architecture: domain layer — pure TypeScript, no framework imports
 */

import type { ImageTransform } from '../ImageTransform';

export interface ZoomControls {
  canZoomIn: boolean;
  canZoomOut: boolean;
  zoomPercentage: number;
}

export class ZoomController {
  constructor(private transform: ImageTransform) {}

  zoomIn(containerWidth: number, containerHeight: number): void {
    if (!this.transform.canZoomIn()) return;
    this.transform.zoom(1, containerWidth / 2, containerHeight / 2);
  }

  zoomOut(containerWidth: number, containerHeight: number): void {
    if (!this.transform.canZoomOut()) return;
    this.transform.zoom(-1, containerWidth / 2, containerHeight / 2);
  }

  reset(): void {
    this.transform.reset();
  }

  fitToWindow(
    imageWidth: number,
    imageHeight: number,
    windowWidth: number,
    windowHeight: number
  ): void {
    this.transform.fitToWindow(imageWidth, imageHeight, windowWidth, windowHeight);
  }

  actualSize(): void {
    this.transform.reset();
  }

  get controls(): ZoomControls {
    return {
      canZoomIn: this.transform.canZoomIn(),
      canZoomOut: this.transform.canZoomOut(),
      zoomPercentage: this.transform.getZoomPercentage()
    };
  }

  get cssTransform(): string {
    return this.transform.getCSSTransform();
  }
}
