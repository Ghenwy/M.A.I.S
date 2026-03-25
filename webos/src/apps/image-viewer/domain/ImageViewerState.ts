/**
 * domain/ImageViewerState.ts — Core state management for image viewer
 * Hexagonal architecture: domain layer — pure TypeScript, no framework imports
 */

import type { ImageState } from './types';
import { ImageTransform } from '../ImageTransform';

export class ImageViewerState {
  public imageState: ImageState = {
    path: '',
    url: '',
    loading: false,
    error: '',
    naturalWidth: 0,
    naturalHeight: 0
  };

  public currentIndex = 0;
  public showInfo = false;

  constructor(
    private transform: ImageTransform,
    private imageList: string[]
  ) {}

  setImageList(imageList: string[]): void {
    this.imageList = imageList;
    if (imageList.length === 0) {
      this.currentIndex = 0;
      this.imageState.path = '';
      this.imageState.url = '';
      this.imageState.loading = false;
      this.imageState.error = '';
      return;
    }
    if (this.currentIndex >= imageList.length) {
      this.loadByIndex(imageList.length - 1);
    }
  }

  loadImage(path: string): void {
    this.imageState.path = path;
    this.imageState.loading = true;
    this.imageState.error = '';
    this.transform.reset();
    this.imageState.url = '/api/fs/raw?path=' + encodeURIComponent(path);
  }

  loadByIndex(index: number): void {
    if (index < 0 || index >= this.imageList.length) return;
    this.currentIndex = index;
    this.loadImage(this.imageList[index]);
  }

  handleImageLoad(naturalWidth: number, naturalHeight: number): void {
    this.imageState.error = '';
    this.imageState.loading = false;
    this.imageState.naturalWidth = naturalWidth;
    this.imageState.naturalHeight = naturalHeight;
  }

  handleImageError(message: string): void {
    this.imageState.error = message;
    this.imageState.loading = false;
  }

  get hasPrev(): boolean {
    return this.imageList.length > 1 && this.currentIndex > 0;
  }

  get hasNext(): boolean {
    return this.imageList.length > 1 && this.currentIndex < this.imageList.length - 1;
  }

  get navigationState() {
    return {
      hasPrev: this.hasPrev,
      hasNext: this.hasNext,
      currentIndex: this.currentIndex,
      totalCount: this.imageList.length
    };
  }
}
