/**
 * Desktop Icons - Icon rendering with drag & drop, context menus, and persistence
 * @module shell/desktop
 */

import type { EventBus } from '../ipc/types';
import type { VirtualFileSystem } from '../vfs/types';
import { desktopConfigService } from './desktop/DesktopConfigService';
import { DesktopIconDragController } from './desktop/DesktopIconDragController';
import { DesktopContextMenuHandler } from './desktop/DesktopContextMenuHandler';
import { DesktopIconRenderer } from './desktop/DesktopIconRenderer';
import type { DesktopShortcut } from './desktop/types';

export const DESKTOP_SHORTCUTS: DesktopShortcut[] = [
  { appId: 'terminal',       label: 'Terminal',    icon: 'terminal' },
  { appId: 'file-explorer',  label: 'Files',       icon: 'folder' },
  { appId: 'text-editor',    label: 'Editor',      icon: 'edit' },
  { appId: 'calculator',     label: 'Calculator',  icon: 'calculator' },
  { appId: 'image-viewer',   label: 'Images',      icon: 'image' },
  { appId: 'system-monitor', label: 'Monitor',     icon: 'monitor' },
  { appId: 'preferences',      label: 'Preferences', icon: 'settings' },
  { appId: 'mais-dashboard',   label: 'Dashboard',   icon: 'mais-dashboard' },
  { appId: 'maistack',         label: 'MaiStack',    icon: 'maistack' },
  { appId: 'maistack-git',     label: 'Git',         icon: 'maistack-git' },
  { appId: 'mais-audit',     label: 'Audit',        icon: 'mais-audit' },
];

export const ICON_SVG: Record<string, string> = {
  terminal: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>`,
  folder: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>`,
  edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
  calculator: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="10" x2="8" y2="10.01"/><line x1="12" y1="10" x2="12" y2="10.01"/><line x1="16" y1="10" x2="16" y2="10.01"/><line x1="8" y1="14" x2="8" y2="14.01"/><line x1="12" y1="14" x2="12" y2="14.01"/><line x1="16" y1="14" x2="16" y2="14.01"/><line x1="8" y1="18" x2="12" y2="18"/><line x1="16" y1="18" x2="16" y2="18.01"/></svg>`,
  image: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>`,
  monitor: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`,
  settings: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  'mais-dashboard': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>`,
  'maistack': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><line x1="9" y1="10" x2="15" y2="10"/><line x1="9" y1="14" x2="13" y2="14"/></svg>`,
  'maistack-git': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M13 6h3a2 2 0 0 1 2 2v7"/><line x1="6" y1="9" x2="6" y2="21"/></svg>`,
  'mais-audit': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12l2 2 4-4"/><path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z"/></svg>`,
};

export class DesktopIcons {
  private el: HTMLElement;
  private selectedId: string | null = null;
  private dragController: DesktopIconDragController | null = null;
  private contextMenuHandler: DesktopContextMenuHandler | null = null;
  private iconRenderer: DesktopIconRenderer | null = null;
  private iconLabels: Map<string, string> = new Map();
  private bus: EventBus;
  private parent: HTMLElement;

  constructor(parent: HTMLElement, bus: EventBus) {
    this.parent = parent;
    this.bus = bus;
    this.el = document.createElement('div');
    this.el.id = 'os-desktop-icons';
    this.el.style.cssText = [
      'position: absolute',
      'inset: 0',
      'z-index: 200',
      'pointer-events: none',
    ].join(';');

    parent.appendChild(this.el);
  }

  async init(vfs: VirtualFileSystem): Promise<void> {
    await desktopConfigService.init(vfs);

    // Initialize drag controller
    this.dragController = new DesktopIconDragController(this.el, desktopConfigService);

    // Initialize context menu handler
    this.contextMenuHandler = new DesktopContextMenuHandler(this.parent, this.bus, this.iconLabels);

    // Initialize icon renderer
    this.iconRenderer = new DesktopIconRenderer(this.el, this.bus, this.dragController, this.iconLabels, this.select.bind(this));

    // Setup event bus subscriptions
    this.setupBusSubscriptions();

    // Render icons
    this.renderAllIcons();

    // Setup context menu handlers
    this.setupContextMenuHandlers();
  }

  private setupBusSubscriptions(): void {
    // Organize icons
    this.bus.on('desktop:organize', () => {
      this.organizeIcons();
    });

    // Refresh desktop
    this.bus.on('desktop:refresh', () => {
      this.refresh();
    });

    // Reset icon position
    this.bus.on('desktop:reset-position', ({ appId }: { appId: string }) => {
      desktopConfigService.removeIconPosition(appId);
      this.refresh();
    });

    // Rename icon
    this.bus.on('desktop:rename', ({ appId }: { appId: string }) => {
      this.iconRenderer?.startRename(appId);
    });

    // Remove icon from desktop
    this.bus.on('desktop:remove-icon', ({ appId }: { appId: string }) => {
      desktopConfigService.removeIconPosition(appId);
      this.refresh();
    });
  }

  private renderAllIcons(): void {
    DESKTOP_SHORTCUTS.forEach((shortcut, i) => {
      this.iconRenderer?.renderIcon(shortcut, i, ICON_SVG);
    });
  }

  private setupContextMenuHandlers(): void {
    const contextMenuHandler = (e: Event) => {
      const me = e as MouseEvent;
      const target = me.target as HTMLElement | null;

      if (!target || !this.contextMenuHandler?.shouldHandleDesktopContextMenu(target)) {
        return;
      }

      me.preventDefault();
      me.stopPropagation();

      const iconEl = target.closest('[data-desktop-icon]') as HTMLElement;

      if (iconEl) {
        // Click was on an icon - show icon menu
        const appId = iconEl.dataset.desktopIcon;
        if (appId) {
          this.select(appId, iconEl);
          this.contextMenuHandler.showIconContextMenu(me.clientX, me.clientY, appId);
        }
      } else {
        // Click was on empty space - show background menu
        this.contextMenuHandler.showBackgroundContextMenu(me.clientX, me.clientY);
      }
    };

    this.parent.addEventListener('contextmenu', contextMenuHandler, true);
  }

  private organizeIcons(): void {
    // Reset all positions to grid
    desktopConfigService.getAllIconPositions().forEach(pos => {
      desktopConfigService.removeIconPosition(pos.appId);
    });
    this.refresh();
  }

  private refresh(): void {
    this.contextMenuHandler?.closeContextMenu();

    // Clear and re-render icons
    this.iconRenderer?.clear();
    this.renderAllIcons();
  }

  closeContextMenu(): void {
    this.contextMenuHandler?.closeContextMenu();
  }

  private select(appId: string, cell: HTMLElement): void {
    if (this.selectedId) {
      const prev = this.el.querySelector<HTMLElement>(`[data-desktop-icon="${this.selectedId}"]`);
      if (prev) prev.style.background = '';
    }
    this.selectedId = appId;
    cell.style.background = 'var(--os-accent-subtle)';
  }

  destroy(): void {
    if (this.dragController) {
      this.dragController.destroy();
    }

    if (this.iconRenderer) {
      this.iconRenderer.destroy();
    }

    if (this.contextMenuHandler) {
      this.contextMenuHandler.destroy();
    }

    this.closeContextMenu();

    this.el.remove();
    this.el = null as unknown as HTMLElement;
    this.selectedId = null;
  }
}

export function mountDesktopIcons(parent: HTMLElement, bus: EventBus): DesktopIcons {
  return new DesktopIcons(parent, bus);
}
