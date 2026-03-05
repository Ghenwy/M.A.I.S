import type { AppManifest } from '../types';

export const dashboardManifest: AppManifest = {
  id: 'mais-dashboard',
  name: 'MAIS Dashboard',
  version: '1.0.0',
  description: 'MAIS+ Framework operational dashboard -- agents, memory, executor, intelligence',
  icon: 'mais-dashboard',
  category: 'system',
  entrypoint: 'apps/mais-dashboard/index',
  windowDefaults: {
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    resizable: true,
    centered: true,
  },
  permissions: {
    vfs: 'read',
    notifications: true,
    ipc: ['theme:change', 'window:focus', 'app:launch'],
  },
  keywords: ['dashboard', 'monitoring', 'agents', 'memory', 'mais', 'executor'],
};
