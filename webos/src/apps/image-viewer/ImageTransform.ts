/**
 * ImageTransform.ts — GPU transforms for Image Viewer
 * Scale 10-800%, pan via translate3d, GPU-optimized
 */

export interface TransformState {
  zoom: number; // 0.1 to 8.0 (10-800%)
  panX: number;
  panY: number;
}

export class ImageTransform {
  private state: TransformState = {
    zoom: 1,
    panX: 0,
    panY: 0,
  };

  private readonly minZoom: number = 0.1; // 10%
  private readonly maxZoom: number = 8.0; // 800%
  private readonly zoomStep: number = 0.1;

  getTransform(): TransformState {
    return { ...this.state };
  }

  zoom(delta: number, cursorX: number, cursorY: number): void {
    const oldZoom = this.state.zoom;
    const newZoom = Math.min(
      Math.max(oldZoom + delta * this.zoomStep, this.minZoom),
      this.maxZoom
    );

    if (newZoom !== oldZoom) {
      const zoomChange = newZoom / oldZoom;
      this.state.panX = cursorX + (this.state.panX - cursorX) * zoomChange;
      this.state.panY = cursorY + (this.state.panY - cursorY) * zoomChange;
      this.state.zoom = newZoom;
    }
  }

  pan(deltaX: number, deltaY: number): void {
    this.state.panX += deltaX;
    this.state.panY += deltaY;
  }

  reset(): void {
    this.state = { zoom: 1, panX: 0, panY: 0 };
  }

  fitToWindow(imageWidth: number, imageHeight: number, windowWidth: number, windowHeight: number): void {
    const widthRatio = windowWidth / imageWidth;
    const heightRatio = windowHeight / imageHeight;
    const fitZoom = Math.min(widthRatio, heightRatio);

    this.state.zoom = Math.max(fitZoom, this.minZoom);
    this.state.panX = (windowWidth - imageWidth * this.state.zoom) / 2;
    this.state.panY = (windowHeight - imageHeight * this.state.zoom) / 2;
  }

  getCSSTransform(): string {
    return `scale3d(${this.state.zoom}, ${this.state.zoom}, 1) translate3d(${this.state.panX}px, ${this.state.panY}px, 0)`;
  }

  getZoomPercentage(): number {
    return Math.round(this.state.zoom * 100);
  }

  canZoomIn(): boolean {
    return this.state.zoom < this.maxZoom;
  }

  canZoomOut(): boolean {
    return this.state.zoom > this.minZoom;
  }
}
