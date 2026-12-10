import { mount, unmount } from 'svelte';
import type { EventBus } from '../ipc/types';
import type { VirtualFileSystem } from '../vfs/types';
import type { AppManifest } from '../apps/types';
import { mountWallpaper } from './Wallpaper';
import { mountTopPanel } from './TopPanel';
import { mountDock, BUILT_IN_APPS } from './Dock';
import { mountDesktopIcons } from './DesktopIcons';
import { getMaisRoot } from '../services/MaisPathService';
import { optionalFileReadUrl } from '../services/FsReadUrl';
import { fetchWithCsrf } from '../services/CsrfService';
import SearchOverlay from '../components/SearchOverlay.svelte';
import Toast from '../components/Toast.svelte';
import { NotificationService } from '../services/NotificationService';
import type { ToastEntry } from '../services/NotificationService';
import { LauncherService } from '../services/LauncherService';
import { StateStore } from '../wm/StateStore';
import { AudioService } from '../services/AudioService';
import { MetricsService } from '../services/MetricsService';
import { KeyboardNavigationService } from '../services/KeyboardNavigationService';
import { SettingsService } from '../services/SettingsService';
import { BuiltInAppRegistry } from './AppRegistry';

// Type definitions for Svelte components
type SvelteComponentConstructor = ReturnType<typeof mount>;
type SvelteComponentExport = { default: SvelteComponentConstructor };

// Global listener registry for memory leak tracking
const globalListeners: Array<{
  target: EventTarget;
  event: string;
  handler: EventListenerOrEventListenerObject;
}> = [];

function trackGlobalListener(
  target: EventTarget,
  event: string,
  handler: EventListenerOrEventListenerObject
): void {
  globalListeners.push({ target, event, handler });
  target.addEventListener(event, handler);
}

export function cleanupGlobalListeners(): void {
  globalListeners.forEach(({ target, event, handler }) => {
    target.removeEventListener(event, handler);
  });
  globalListeners.length = 0;
}

export interface WindowManagerLike {
  unfocusAll?(): void;
  createWindow(manifest: AppManifest, args?: Record<string, unknown>): string;
  closeWindow(id: string): void;
  focusWindow(id: string): void;
  restoreWindow?(id: string): void;
  getWindows(): { id: string }[];
}

export async function initShell(
  root: HTMLElement,
  bus: EventBus,
  wm: WindowManagerLike,
  vfs: VirtualFileSystem,
): Promise<void> {
  root.style.cssText = [
    'position: relative',
    'width: 100vw',
    'height: 100vh',
    'overflow: hidden',
    'font-family: var(--os-font-ui)',
  ].join(';');

  mountWallpaper(root, bus);
  const desktopIcons = mountDesktopIcons(root, bus);
  await desktopIcons.init(vfs);
  mountTopPanel(root, bus);
  mountDock(root, bus);

  // --- Settings Persistence ---
  await SettingsService.init(vfs);

  // Apply saved dock position if different from constructor default ('right')
  const savedDockPos = SettingsService.getSync('dockPosition');
  if (savedDockPos && savedDockPos !== 'right') {
    bus.emit('dock:position:change', { position: savedDockPos });
  }

  // --- Metrics Service (shared poll — TopPanel + VitalsBar subscribe) ---
  MetricsService.start();

  // --- Notifications ---
  NotificationService.init(bus);

  // --- Audio Service ---
  AudioService.init();
  bus.on('window:open', () => AudioService.play('window-open'));
  bus.on('window:close', () => AudioService.play('window-close'));
  bus.on('notification:show', () => AudioService.play('notification'));
  bus.on('os:boot', () => AudioService.play('boot'));

  // --- Keyboard Navigation (WCAG 2.1.2) ---
  KeyboardNavigationService.init();

  // Resume AudioContext on first user gesture (autoplay policy compliance).
  // Uses { once: true } for self-cleaning — bypasses trackGlobalListener intentionally
  // so a stale reference is never held in the global cleanup registry after firing.
  const resumeAudioOnce = () => {
    AudioService.resumeOnGesture();
  };
  document.addEventListener('click', resumeAudioOnce, { once: true });
  document.addEventListener('keydown', resumeAudioOnce, { once: true });

  // Telegram auto-start on boot — if credentials present and bot not running
  bus.on('os:boot', async () => {
    const MAIS_ROOT = getMaisRoot();
    try {
      const BOOT_FETCH_TIMEOUT = 5000;
      const settingsCtrl = new AbortController();
      const settingsTimer = setTimeout(() => settingsCtrl.abort(), BOOT_FETCH_TIMEOUT);
      let settingsRes: Response;
      try {
        settingsRes = await fetch(
          optionalFileReadUrl(`${MAIS_ROOT}/.claude/settings.local.json`),
          { signal: settingsCtrl.signal }
        );
      } finally {
        clearTimeout(settingsTimer);
      }
      const settingsJson = await settingsRes.json() as { ok: boolean; data?: string };
      if (!settingsJson.ok || !settingsJson.data) return;
      const settings = JSON.parse(settingsJson.data) as {
        secrets?: { telegram_bot_token?: { value?: string } }
      };
      const token = settings.secrets?.telegram_bot_token?.value;
      if (!token) return;

      // If audit log exists, bot may already be running — skip auto-start
      const auditPath = `${MAIS_ROOT}/.claude/Framework/logs/bot-audit.jsonl`;
      const existsCtrl = new AbortController();
      const existsTimer = setTimeout(() => existsCtrl.abort(), BOOT_FETCH_TIMEOUT);
      let existsRes: Response;
      try {
        existsRes = await fetch(`/api/fs/exists?path=${encodeURIComponent(auditPath)}`, { signal: existsCtrl.signal });
      } finally {
        clearTimeout(existsTimer);
      }
      const existsJson = await existsRes.json() as { ok: boolean; data?: boolean };
      if (existsJson.data) return;

      // Launch daemon through dedicated capability to keep shell-exec narrow.
      await fetchWithCsrf('/api/system/telegram-daemon/start', {
        method: 'POST',
      });
    } catch (err) {
      console.warn('[Boot] Telegram auto-start failed:', err instanceof Error ? err.message : String(err));
    }
  });

  // --- App Mount Pipeline ---
  const mountedApps: Map<string, SvelteComponentConstructor> = new Map();

  LauncherService.init(bus, BUILT_IN_APPS);

  bus.on('app:launch', async ({ appId, args, filePath }) => {
    const minimizedWindow = StateStore
      .getState()
      .windowOrder
      .map((windowId) => StateStore.getWindow(windowId))
      .reverse()
      .find((record) => record?.appId === appId && record.state === 'minimized');

    if (minimizedWindow) {
      if (typeof wm.restoreWindow === 'function') {
        wm.restoreWindow(minimizedWindow.id);
      } else {
        wm.focusWindow(minimizedWindow.id);
      }
      return;
    }

    const entry = BuiltInAppRegistry.load(appId);
    if (!entry) {
      console.warn(`[Shell] Unknown app: ${appId}`);
      return;
    }

    const mergedArgs = { ...args, ...(filePath ? { filePath } : {}) };
    const windowId = wm.createWindow(entry.manifest, mergedArgs);

    const contentEl = document.querySelector<HTMLElement>(
      `[data-window-id="${windowId}"] [data-content]`,
    );
    if (!contentEl) {
      console.warn(`[Shell] No content element for window: ${windowId}`);
      return;
    }

    try {
      const module = await entry.loader() as SvelteComponentExport;
      const Component = module.default;
      const props = BuiltInAppRegistry.buildRuntimeProps(appId, vfs, bus, { ...mergedArgs, _windowId: windowId });
      // Dynamically loaded Svelte components need type assertion for mount
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const comp = mount(Component as typeof SearchOverlay, { target: contentEl, props: props as any });
      mountedApps.set(windowId, comp);
    } catch (err) {
      console.error(`[Shell] Failed to mount ${appId}:`, err);
      contentEl.textContent = `Failed to load ${entry.manifest.name}`;
    }
  });

  bus.on('window:close', ({ windowId }) => {
    const comp = mountedApps.get(windowId);
    if (comp) {
      unmount(comp);
      mountedApps.delete(windowId);
    }
  });

  // --- Keyboard shortcut wiring ---
  trackGlobalListener(window, 'os:window:close-focused', () => {
    const focusedId = StateStore.getState().focusedWindowId;
    if (focusedId) {
      wm.closeWindow(focusedId);
    }
  });

  trackGlobalListener(window, 'os:window:switch', () => {
    const windows = wm.getWindows();
    if (windows.length < 2) return;
    const focusedId = StateStore.getState().focusedWindowId;
    const currentIdx = windows.findIndex((w) => w.id === focusedId);
    const nextIdx = (currentIdx + 1) % windows.length;
    wm.focusWindow(windows[nextIdx].id);
  });

  // --- SearchOverlay (App Launcher) ---
  const launcherContainer = document.createElement('div');
  launcherContainer.id = 'os-launcher-container';
  root.appendChild(launcherContainer);

  let launcherVisible = false;
  let launcherComp: SvelteComponentConstructor | null = null;

  function showLauncher(): void {
    if (launcherVisible) return;
    launcherVisible = true;
    launcherComp = mount(SearchOverlay, {
      target: launcherContainer,
      props: {
        apps: BUILT_IN_APPS,
        onlaunch: (appId: string) => {
          bus.emit('app:launch', { appId });
        },
        onclose: () => hideLauncher(),
      },
    });
  }

  function hideLauncher(): void {
    if (!launcherVisible) return;
    if (launcherComp) {
      unmount(launcherComp);
      launcherComp = null;
    }
    launcherVisible = false;
  }

  trackGlobalListener(window, 'os:launcher:toggle', () => {
    if (launcherVisible) {
      hideLauncher();
    } else {
      showLauncher();
    }
  });

  // --- Toast Container ---
  const toastContainer = document.createElement('div');
  toastContainer.id = 'os-toast-container';
  toastContainer.style.cssText = [
    'position: fixed',
    'top: 40px',
    'right: 16px',
    'z-index: 9000',
    'display: flex',
    'flex-direction: column',
    'gap: 8px',
    'pointer-events: none',
  ].join(';');
  root.appendChild(toastContainer);

  interface ToastComponentEntry {
    comp: SvelteComponentConstructor;
    el: HTMLDivElement;
  }

  const toastComps: Map<string, ToastComponentEntry> = new Map();

  NotificationService.subscribe((toasts: ToastEntry[]) => {
    const currentIds = new Set(toasts.map((t) => t.id));

    toasts.forEach((toast) => {
      if (!toastComps.has(toast.id)) {
        const el = document.createElement('div');
        el.style.pointerEvents = 'all';
        toastContainer.appendChild(el);
        const comp = mount(Toast, {
          target: el,
          props: {
            id: toast.id,
            title: toast.title,
            message: toast.message,
            type: toast.type,
            duration: toast.duration,
            actions: toast.actions ?? [],
            ondismiss: (id: string) => NotificationService.dismiss(id),
          },
        });
        toastComps.set(toast.id, { comp, el });
      }
    });

    toastComps.forEach((entry, id) => {
      if (!currentIds.has(id)) {
        unmount(entry.comp);
        entry.el.remove();
        toastComps.delete(id);
      }
    });
  });

  trackGlobalListener(root, 'click', (e) => {
    const target = e.target as HTMLElement;
    const isDesktopClick =
      target === root ||
      target.id === 'os-wallpaper';

    if (isDesktopClick && wm.unfocusAll) {
      wm.unfocusAll();
    }
  });
}
