import type { AppManifest } from '../types';

export const fileExplorerManifest: AppManifest = {
  id: 'file-explorer',
  name: 'File Explorer',
  version: '1.0.0',
  description: 'Virtual file system browser and manager',
  icon: 'folder',
  category: 'utility',
  entrypoint: 'src/apps/file-explorer/FileExplorer.svelte',
  windowDefaults: {
    width: 900,
    height: 700,
    minWidth: 500,
    minHeight: 400,
    resizable: true,
    centered: true,
  },
  permissions: {
    vfs: 'read-write',
    clipboard: true,
    notifications: true,
    ipc: ['vfs:change', 'vfs:error'],
  },
  keywords: ['file', 'browser', 'manager', 'vfs', 'folder'],
  fileAssociations: [],
};
