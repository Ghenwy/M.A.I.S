import { mount, unmount } from 'svelte';
import type { EventBus } from '../ipc/types';
import type { VirtualFileSystem } from '../vfs/types';
import type { AppManifest } from '../apps/types';
import { mountWallpaper } from './Wallpaper';
import { mountTopPanel } from './TopPanel';
import { mountDock, BUILT_IN_APPS } from './Dock';
import { mountDesktopIcons } from './DesktopIcons';
import { getMaisRoot } from '../services/MaisPathService';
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
  getWindows(): { id: string }[];
}

type ComponentLoader = () => Promise<SvelteComponentExport>;

const APP_LOADERS: Record<string, ComponentLoader> = {
  'terminal': () => import('../apps/terminal/Terminal.svelte'),
  'file-explorer': () => import('../apps/file-explorer/FileExplorer.svelte'),
  'text-editor': () => import('../apps/text-editor/TextEditor.svelte'),
  'calculator': () => import('../apps/calculator/Calculator.svelte'),
  'image-viewer': () => import('../apps/image-viewer/ImageViewer.svelte'),
  'system-monitor': () => import('../apps/system-monitor/SystemMonitor.svelte'),
  'preferences': () => import('../apps/preferences/Preferences.svelte'),
  'mais-dashboard': () => import('../apps/mais-dashboard/MaisDashboard.svelte'),
  'maistack': () => import('../apps/maistack/MaiStack.svelte'),
  'maistack-git': () => import('../apps/maistack/MaiStackGit.svelte'),
  'mais-audit': () => import('../apps/mais-audit/MaisAudit.svelte'),
};

function buildAppProps(
  appId: string,
  vfs: VirtualFileSystem,
  bus: EventBus,
  args?: Record<string, unknown>,
): Record<string, unknown> | { [key: string]: unknown } {
  switch (appId) {
    case 'terminal':
      return { vfs, bus, windowId: args?._windowId };
    case 'file-explorer':
      return { vfs, bus };
    case 'text-editor':
      return { vfs, filePath: args?.filePath };
    case 'image-viewer':
      return {
        imageList: args?.filePath ? [args.filePath] : (args?.imageList ?? []),
      };
    case 'system-monitor':
      return { wmState: StateStore.getState(), bus };
    case 'preferences':
      return { bus };
    case 'mais-dashboard':
      return { bus, windowId: args?._windowId };
    case 'maistack':
      return { bus, windowId: args?._windowId };
    case 'maistack-git':
      return { bus, windowId: args?._windowId };
    case 'mais-audit':
      return { bus, windowId: args?._windowId };
    case 'calculator':
    default:
      return {};
  }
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
  console.log('[Shell] SettingsService initialized');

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

  // Resume AudioContext on first user gesture (autoplay policy compliance)
  const resumeAudioOnce = () => {
    AudioService.resumeOnGesture();
    document.removeEventListener('click', resumeAudioOnce);
    document.removeEventListener('keydown', resumeAudioOnce);
  };
  trackGlobalListener(document, 'click', resumeAudioOnce);
  trackGlobalListener(document, 'keydown', resumeAudioOnce);

  // Telegram auto-start on boot — if credentials present and bot not running
  bus.on('os:boot', async () => {
    const MAIS_ROOT = getMaisRoot();
    try {
      const settingsRes = await fetch(
        `/api/fs/read?path=${encodeURIComponent(`${MAIS_ROOT}/.claude/settings.local.json`)}`
      );
      const settingsJson = await settingsRes.json() as { ok: boolean; data?: string };
      if (!settingsJson.ok || !settingsJson.data) return;
      const settings = JSON.parse(settingsJson.data) as {
        secrets?: { telegram_bot_token?: { value?: string } }
      };
      const token = settings.secrets?.telegram_bot_token?.value;
      if (!token) return;

      // If audit log exists, bot may already be running — skip auto-start
      const auditPath = `${MAIS_ROOT}/.claude/Framework/logs/bot-audit.jsonl`;
      const existsRes = await fetch(`/api/fs/exists?path=${encodeURIComponent(auditPath)}`);
      const existsJson = await existsRes.json() as { ok: boolean; data?: boolean };
      if (existsJson.data) return;

      // Launch daemon
      await fetchWithCsrf('/api/shell/exec', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cmd: 'bash',
          args: ['-c', `CLAUDECODE= nohup node ${MAIS_ROOT}/.claude/core/scripts/notifications/bot-daemon.js > /dev/null 2>&1 &`].join('\x00'),
          cwd: MAIS_ROOT,
        }),
      });
    } catch { /* non-blocking — boot continues regardless */ }
  });

  // --- App Mount Pipeline ---
  const manifests = new Map(BUILT_IN_APPS.map((m) => [m.id, m]));
  const mountedApps: Map<string, SvelteComponentConstructor> = new Map();

  LauncherService.init(bus, BUILT_IN_APPS);

  bus.on('app:launch', async ({ appId, args, filePath }) => {
    const manifest = manifests.get(appId);
    if (!manifest) {
      console.warn(`[Shell] Unknown app: ${appId}`);
      return;
    }

    const loader = APP_LOADERS[appId];
    if (!loader) {
      console.warn(`[Shell] No loader for app: ${appId}`);
      return;
    }

    const mergedArgs = { ...args, ...(filePath ? { filePath } : {}) };
    const windowId = wm.createWindow(manifest, mergedArgs);

    const contentEl = document.querySelector<HTMLElement>(
      `[data-window-id="${windowId}"] [data-content]`,
    );
    if (!contentEl) {
      console.warn(`[Shell] No content element for window: ${windowId}`);
      return;
    }

    try {
      const module = await loader();
      const Component = module.default;
      const props = buildAppProps(appId, vfs, bus, { ...mergedArgs, _windowId: windowId });
      // Dynamically loaded Svelte components need type assertion for mount
      const comp = mount(Component as typeof SearchOverlay, { target: contentEl, props: props as any });
      mountedApps.set(windowId, comp);
    } catch (err) {
      console.error(`[Shell] Failed to mount ${appId}:`, err);
      contentEl.textContent = `Failed to load ${manifest.name}`;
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
