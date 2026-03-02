import type { AppManifest } from '../types';

export const ImageViewerManifest: AppManifest = {
  id: 'image-viewer',
  name: 'Image Viewer',
  version: '1.0.0',
  description: 'GPU-accelerated image viewer with zoom and pan (10-800%)',
  icon: '🖼️',
  category: 'media',
  entrypoint: 'src/apps/image-viewer/ImageViewer.svelte',
  windowDefaults: {
    width: 900,
    height: 700,
    minWidth: 500,
    minHeight: 400,
    centered: true,
    resizable: true,
  },
  permissions: {
    vfs: 'read',
    clipboard: false,
    notifications: false,
  },
  keywords: ['image', 'viewer', 'photo', 'media'],
  fileAssociations: ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp', '.svg'],
};
