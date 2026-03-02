import './tokens/tokens.css';
import './tokens/window-chrome.css';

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

  // Seed VFS with demo content only when no server backend available
  if (backendLevel === 2) {
    const { seedVFS } = await import('./vfs/seedVFS');
    await seedVFS(VFSInstance);
  }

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

  // Ctrl+/ : toggle shortcut help dialog
  const { mount: sMount, unmount: sUnmount } = await import('svelte');
  let shortcutHelpInstance: Record<string, unknown> | null = null;
  KeyboardShortcuts.register('ctrl+/', (e) => {
    e.preventDefault();
    if (shortcutHelpInstance) {
      sUnmount(shortcutHelpInstance);
      shortcutHelpInstance = null;
    } else {
      import('./components/ShortcutHelp.svelte').then(({ default: ShortcutHelp }) => {
        shortcutHelpInstance = sMount(ShortcutHelp, {
          target: document.body,
          props: {
            visible: true,
            onClose: () => {
              if (shortcutHelpInstance) {
                sUnmount(shortcutHelpInstance);
                shortcutHelpInstance = null;
              }
            },
          },
        });
      });
    }
  });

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
