import type { WindowRecord, WindowBounds } from './types';
import type { EventBus } from '../ipc/types';
import type { AppManifest } from '../apps/types';
import { StateStore } from './StateStore';
import { ZIndexManager } from './ZIndexManager';
import { DragController } from './DragController';
import { ResizeController } from './ResizeController';

const RESIZE_POSITIONS = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'] as const;

function generateWindowId(): string {
  return `wnd-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function clampBounds(
  bounds: WindowBounds,
  containerWidth: number,
  containerHeight: number,
): WindowBounds {
  return {
    x: Math.max(0, Math.min(bounds.x, containerWidth - bounds.width)),
    y: Math.max(0, Math.min(bounds.y, containerHeight - bounds.height)),
    width: bounds.width,
    height: bounds.height,
  };
}

function createWindowElement(record: WindowRecord): HTMLElement {
  const win = document.createElement('div');
  win.className = 'os-window os-glass-shadow-window';
  win.id = `window-${record.id}`;
  win.setAttribute('data-window-id', record.id);
  win.setAttribute('role', 'dialog');
  win.setAttribute('aria-label', record.title);

  win.style.cssText = [
    `position: absolute`,
    `left: 0px`,
    `top: 0px`,
    `transform: translate3d(${record.bounds.x}px, ${record.bounds.y}px, 0)`,
    `width: ${record.bounds.width}px`,
    `height: ${record.bounds.height}px`,
    `z-index: ${record.zIndex}`,
    `overflow: hidden`,
    `border-radius: var(--os-radius-window)`,
  ].join('; ');

  const titlebar = document.createElement('div');
  titlebar.className = 'os-titlebar';
  titlebar.setAttribute('data-titlebar', '');

  const controls = document.createElement('div');
  controls.className = 'os-window-controls';
  for (const [cls, action, label] of [
    ['os-btn-close', 'close', 'Close'],
    ['os-btn-min', 'minimize', 'Minimize'],
    ['os-btn-max', 'maximize', 'Maximize'],
  ] as const) {
    const btn = document.createElement('button');
    btn.className = cls;
    btn.dataset.action = action;
    btn.setAttribute('aria-label', label);
    controls.appendChild(btn);
  }

  const titleSpan = document.createElement('span');
  titleSpan.className = 'os-window-title';
  titleSpan.textContent = record.title;

  titlebar.appendChild(controls);
  titlebar.appendChild(titleSpan);

  const content = document.createElement('div');
  content.className = 'os-window-content';
  content.setAttribute('data-content', '');

  const handles = document.createElement('div');
  handles.className = 'os-resize-handles';
  for (const pos of RESIZE_POSITIONS) {
    const h = document.createElement('div');
    h.className = `os-resize-handle os-resize-handle--${pos}`;
    h.setAttribute('data-resize', pos);
    handles.appendChild(h);
  }

  win.appendChild(titlebar);
  win.appendChild(content);
  win.appendChild(handles);

  return win;
}

interface WindowManagerInterface {
  init(root: HTMLElement, bus: EventBus): void;
  createWindow(manifest: AppManifest, args?: Record<string, unknown>): string;
  closeWindow(id: string): void;
  focusWindow(id: string): void;
  minimizeWindow(id: string): void;
  maximizeWindow(id: string): void;
  restoreWindow(id: string): void;
  getWindows(): WindowRecord[];
}

class WindowManagerImpl implements WindowManagerInterface {
  private root: HTMLElement | null = null;
  private bus: EventBus | null = null;

  init(root: HTMLElement, bus: EventBus): void {
    this.root = root;
    this.bus = bus;
  }

  createWindow(manifest: AppManifest, _args?: Record<string, unknown>): string {
    if (!this.root) throw new Error('WindowManager not initialized');

    const id = generateWindowId();
    const wd = manifest.windowDefaults;

    const containerW = this.root.offsetWidth  || window.innerWidth;
    const containerH = this.root.offsetHeight || window.innerHeight;

    const rawBounds: WindowBounds = {
      x: Math.round((containerW - wd.width)  / 2),
      y: Math.round((containerH - wd.height) / 2),
      width:  wd.width,
      height: wd.height,
    };

    const bounds = clampBounds(rawBounds, containerW, containerH);
    const zIndex = ZIndexManager.getNextZIndex();

    const record: WindowRecord = {
      id,
      appId:      manifest.id,
      title:      manifest.name,
      state:      'normal',
      bounds,
      zIndex,
      isResizable:  wd.resizable !== false,
      isDraggable:  true,
      minWidth:     wd.minWidth  ?? 320,
      minHeight:    wd.minHeight ?? 240,
      maxWidth:     wd.maxWidth,
      maxHeight:    wd.maxHeight,
      element:      document.createElement('div'), // placeholder; replaced below
      createdAt:    Date.now(),
      focusedAt:    Date.now(),
    };

    const el = createWindowElement(record);
    record.element = el;

    StateStore.setWindow(record);

    el.style.animation = 'os-window-open var(--os-dur-window-open) var(--os-ease-spring) forwards';
    el.addEventListener('animationend', function onOpenEnd(evt: AnimationEvent) {
      if (evt.animationName === 'os-window-open') {
        el.style.animation = '';
        el.removeEventListener('animationend', onOpenEnd);
      }
    });

    el.addEventListener('pointerdown', () => this.focusWindow(id), { capture: true });

    const titlebar = el.querySelector<HTMLElement>('[data-titlebar]');
    if (!titlebar) {
      throw new Error('Window titlebar not found');
    }
    const dragCtrl = new DragController();
    dragCtrl.attach(titlebar, el, id, this.root);

    if (record.isResizable) {
      const resizeCtrl = new ResizeController();
      resizeCtrl.attach(el, id);
    }

    titlebar.querySelector('[data-action="close"]')?.addEventListener('click', () => this.closeWindow(id));
    titlebar.querySelector('[data-action="minimize"]')?.addEventListener('click', () => this.minimizeWindow(id));
    titlebar.querySelector('[data-action="maximize"]')?.addEventListener('click', () => this.maximizeWindow(id));

    this.root.appendChild(el);

    this.bus?.emit('window:open', {
      appId:    manifest.id,
      windowId: id,
      title:    manifest.name,
      bounds:   el.getBoundingClientRect(),
    });

    this.focusWindow(id);

    return id;
  }

  closeWindow(id: string): void {
    const record = StateStore.getWindow(id);
    if (!record) return;

    const el = record.element;
    el.style.animation = 'os-window-close var(--os-dur-window-close) var(--os-ease-accelerate) forwards';

    const cleanup = () => {
      el.removeEventListener('animationend', cleanup);
      el.remove();
      StateStore.removeWindow(id);
    };

    el.addEventListener('animationend', cleanup);

    this.bus?.emit('window:close', { windowId: id, appId: record.appId });
  }

  focusWindow(id: string): void {
    const record = StateStore.getWindow(id);
    if (!record) return;

    const previousId = StateStore.getState().focusedWindowId;

    const zIndex = ZIndexManager.raise(id, record.element);

    if (previousId && previousId !== id) {
      const prev = StateStore.getWindow(previousId);
      if (prev) {
        prev.element.classList.remove('is-focused');
      }
    }

    record.element.classList.add('is-focused');
    record.element.removeAttribute('aria-hidden');

    StateStore.setWindow({ ...record, zIndex, focusedAt: Date.now() });
    StateStore.setFocused(id);

    // DOM focus for keyboard navigation and screen readers (WCAG 2.4.3)
    const windowEl = record.element;
    if (windowEl && typeof windowEl.focus === 'function') {
      (windowEl as HTMLElement).focus();
    }

    this.bus?.emit('window:focus', { windowId: id, previousWindowId: previousId, title: record.title });
  }

  minimizeWindow(id: string): void {
    const record = StateStore.getWindow(id);
    if (!record || record.state === 'minimized') return;

    const el = record.element;
    el.style.animation = 'os-window-minimize var(--os-dur-window-minimize) var(--os-ease-spring) forwards';

    const done = () => {
      el.removeEventListener('animationend', done);
      el.style.visibility = 'hidden';
      el.setAttribute('aria-hidden', 'true');
      StateStore.setWindow({ ...record, state: 'minimized' });
    };

    el.addEventListener('animationend', done);
    this.bus?.emit('window:minimize', { windowId: id });
  }

  maximizeWindow(id: string): void {
    const record = StateStore.getWindow(id);
    if (!record || !this.root) return;

    if (record.state === 'maximized') {
      this.restoreWindow(id);
      return;
    }

    const containerW = this.root.offsetWidth  || window.innerWidth;
    const containerH = this.root.offsetHeight || window.innerHeight;

    const panelH = 30;  // --os-height-top-panel
    // Dock is autohide (z-index: 5000), maximized windows use full height and dock appears on top when needed

    const prevBounds = { ...record.bounds };
    const maxBounds: WindowBounds = { x: 0, y: panelH, width: containerW, height: containerH - panelH };

    const el = record.element;
    el.style.transform = `translate3d(0px, ${panelH}px, 0)`;
    el.style.width  = `${maxBounds.width}px`;
    el.style.height = `${maxBounds.height}px`;
    el.style.borderRadius = '0';

    StateStore.setWindow({ ...record, state: 'maximized', bounds: maxBounds, prevBounds });
    this.bus?.emit('window:maximize', { windowId: id });
  }

  restoreWindow(id: string): void {
    const record = StateStore.getWindow(id);
    if (!record) return;

    const target = record.prevBounds ?? record.bounds;
    const el = record.element;

    if (record.state === 'minimized') {
      el.style.visibility = '';
      el.removeAttribute('aria-hidden');
      el.style.animation  = 'os-window-open var(--os-dur-window-open) var(--os-ease-spring) forwards';
      el.addEventListener('animationend', function onRestoreEnd(evt: AnimationEvent) {
        if (evt.animationName === 'os-window-open') {
          el.style.animation = '';
          el.removeEventListener('animationend', onRestoreEnd);
        }
      });
    }

    el.style.transform = `translate3d(${target.x}px, ${target.y}px, 0)`;
    el.style.width  = `${target.width}px`;
    el.style.height = `${target.height}px`;
    el.style.borderRadius = 'var(--os-radius-window)';

    StateStore.setWindow({
      ...record,
      state:      'normal',
      bounds:     target,
      prevBounds: undefined,
    });

    this.focusWindow(id);
    this.bus?.emit('window:restore', { windowId: id });
  }

  unfocusAll(): void {
    const state = StateStore.getState();
    if (state.focusedWindowId) {
      const record = StateStore.getWindow(state.focusedWindowId);
      if (record) {
        record.element.classList.remove('is-focused');
      }
      StateStore.setFocused(null);
    }
  }

  getWindows(): WindowRecord[] {
    return Array.from(StateStore.getState().windows.values());
  }
}

export const wm = new WindowManagerImpl();
