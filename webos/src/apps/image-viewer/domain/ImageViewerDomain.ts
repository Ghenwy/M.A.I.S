/**
 * domain/ImageViewerDomain.ts — Composite domain object for image viewer
 * Hexagonal architecture: domain layer — pure TypeScript, no framework imports
 */

import { ImageTransform } from '../ImageTransform';
import { ImageViewerState } from './ImageViewerState';
import { ZoomController } from './ZoomController';
import { SlideshowManager } from './SlideshowManager';

export class ImageViewerDomain {
  readonly transform: ImageTransform;
  readonly state: ImageViewerState;
  readonly zoom: ZoomController;
  readonly slideshow: SlideshowManager;

  constructor(imageList: string[]) {
    this.transform = new ImageTransform();
    this.state = new ImageViewerState(this.transform, imageList);
    this.zoom = new ZoomController(this.transform);
    this.slideshow = new SlideshowManager(3000);
  }

  destroy(): void {
    this.slideshow.destroy();
  }
}
