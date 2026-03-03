import type { AppManifest } from '../types';

export const systemMonitorManifest: AppManifest = {
  id: 'system-monitor',
  name: 'System Monitor',
  version: '1.0.0',
  description: 'Real-time system metrics and process monitoring',
  icon: 'activity',
  category: 'system',
  entrypoint: 'src/apps/system-monitor/SystemMonitor.svelte',
  windowDefaults: {
    width: 600,
    height: 500,
    minWidth: 400,
    minHeight: 350,
    resizable: true,
    centered: true,
  },
  permissions: {
    notifications: true,
    ipc: ['window:open', 'window:close'],
  },
  keywords: ['system', 'monitor', 'cpu', 'memory', 'processes'],
  fileAssociations: [],
};
