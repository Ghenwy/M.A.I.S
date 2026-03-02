import type { EventBus } from '../ipc/types';
import type { VirtualFileSystem } from '../vfs/types';
import { mountWallpaper } from './Wallpaper';
import { mountTopPanel } from './TopPanel';
import { mountDock } from './Dock';
import { mountDesktopIcons } from './DesktopIcons';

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
