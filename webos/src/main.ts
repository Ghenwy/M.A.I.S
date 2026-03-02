import './tokens/tokens.css';

async function boot(): Promise<void> {
  const root = document.getElementById('os-root');
  if (!root) {
    throw new Error('Missing #os-root mount point');
  }

  // Phase 1: VFS probe
  const { VFSInstance } = await import('./vfs/VirtualFileSystem');
  const vfsReady = await VFSInstance.probe();
  const backendLevel = VFSInstance.getBackendLevel();
  console.log(`[boot] VFS ready=${vfsReady} backend=${backendLevel}`);

  // Phase 2: IPC EventBus
  const { bus } = await import('./ipc/EventBus');

  // Phase 3: Window Manager
  const { wm } = await import('./wm/WindowManager');
  wm.init(root, bus);

  // Phase 4: Shell (Panel + Dock + Wallpaper)
  const { initShell } = await import('./shell/Boot');
  await initShell(root, bus, wm, VFSInstance);

  // Phase 4.5: OS Services
  const { KeyboardShortcuts } = await import('./services/KeyboardShortcuts');
  KeyboardShortcuts.init();

  const { NotificationService } = await import('./services/NotificationService');
  NotificationService.init(bus);

  const { SettingsService } = await import('./services/SettingsService');
  await SettingsService.init(VFSInstance);

  // Phase 5: Boot complete
  bus.emit('os:boot', { timestamp: Date.now() });
  console.log('[boot] MAIS WebOS ready');
}

boot().catch((err) => {
  console.error('[boot] Fatal:', err);
});
