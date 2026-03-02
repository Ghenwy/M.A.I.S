import { mount, unmount } from 'svelte';
import type { EventBus } from '../ipc/types';
import type { VirtualFileSystem } from '../vfs/types';
import { mountWallpaper } from './Wallpaper';
import { mountTopPanel } from './TopPanel';
import { mountDock, BUILT_IN_APPS } from './Dock';
import { mountDesktopIcons } from './DesktopIcons';
import SearchOverlay from '../components/SearchOverlay.svelte';
import Toast from '../components/Toast.svelte';
import { NotificationService } from '../services/NotificationService';
import type { ToastEntry } from '../services/NotificationService';

export interface WindowManagerLike {
  unfocusAll?(): void;
}

export async function initShell(
  root: HTMLElement,
  bus: EventBus,
  wm: WindowManagerLike,
  _vfs: VirtualFileSystem,
): Promise<void> {
  root.style.cssText = [
    'position: relative',
    'width: 100vw',
    'height: 100vh',
    'overflow: hidden',
    'font-family: var(--os-font-ui)',
  ].join(';');

  mountWallpaper(root);
  mountDesktopIcons(root, bus);
  mountTopPanel(root, bus);
  mountDock(root, bus);

  // --- SearchOverlay (App Launcher) ---
  const launcherContainer = document.createElement('div');
  launcherContainer.id = 'os-launcher-container';
  root.appendChild(launcherContainer);

  let launcherVisible = false;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let launcherComp: any = null;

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

  window.addEventListener('os:launcher:toggle', () => {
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

  // Map of toast id -> mounted component
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const toastComps: Map<string, any> = new Map();

  NotificationService.subscribe((toasts: ToastEntry[]) => {
    // Mount new toasts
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

    // Unmount removed toasts
    toastComps.forEach((entry, id) => {
      if (!currentIds.has(id)) {
        unmount(entry.comp);
        entry.el.remove();
        toastComps.delete(id);
      }
    });
  });

  root.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const isDesktopClick =
      target === root ||
      target.id === 'os-wallpaper';

    if (isDesktopClick && wm.unfocusAll) {
      wm.unfocusAll();
    }
  });
}
