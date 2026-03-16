import './tokens/tokens.css';
import './tokens/window-chrome.css';

async function boot(): Promise<void> {
  const root = document.getElementById('os-root');
  if (!root) {
    throw new Error('Missing #os-root mount point');
  }

  // Phase 0.5: Fetch MAIS root and set window.WEBOS_ROOT
  try {
    const res = await fetch('/api/system/mais-root');
    const data = await res.json() as { ok: boolean; data?: { maisRoot?: string }; root?: string };
    // FIX: Use data.data.maisRoot (new endpoint format) or data.root (legacy)
    const maisRoot = data.data?.maisRoot || data.root;
    if (data.ok && maisRoot) {
      (window as any).WEBOS_ROOT = maisRoot;

    }
  } catch (err) {
    console.warn('[boot] Failed to fetch MAIS root:', err);
  }

  // Phase 1: VFS probe
  const { VFSInstance } = await import('./vfs/VirtualFileSystem');
  await VFSInstance.probe();
  VFSInstance.getBackendLevel();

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

  // Phase 5.5: Enter fullscreen mode automatically
  if (document.documentElement.requestFullscreen) {
    document.documentElement.requestFullscreen().catch((err) => {
      console.warn('[boot] Fullscreen not available or blocked:', err);
    });
  }
}

boot().catch((err) => {
  console.error('[boot] Fatal:', err);
});
