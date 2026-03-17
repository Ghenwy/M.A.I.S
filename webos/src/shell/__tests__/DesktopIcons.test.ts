// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { DesktopIcons } from '../DesktopIcons';
import type { EventBus } from '../../ipc/types';
import type { VirtualFileSystem, FSResult } from '../../vfs/types';

function makeEventBus(): EventBus {
  return {
    emit: vi.fn(),
    on: vi.fn().mockReturnValue(() => {}),
    once: vi.fn(),
  } as unknown as EventBus;
}

function makeMockVfs(): VirtualFileSystem {
  // Mock VFS that returns empty/not-found for desktop config
  const notFound = <T>(): Promise<FSResult<T>> => Promise.resolve({
    ok: false,
    error: { code: 'NOT_FOUND', message: 'Not found' }
  });

  return {
    list: notFound,
    read: notFound,
    readText: notFound,
    write: vi.fn().mockResolvedValue({ ok: true }),
    delete: vi.fn().mockResolvedValue({ ok: true }),
    exists: vi.fn().mockResolvedValue(false),
    probe: vi.fn().mockResolvedValue(true),
  } as unknown as VirtualFileSystem;
}

describe('DesktopIcons', () => {
  it('should create a container element inside parent', async () => {
    const parent = document.createElement('div');
    document.body.appendChild(parent);
    const bus = makeEventBus();
    const icons = new DesktopIcons(parent, bus);
    await icons.init(makeMockVfs());
    const container = parent.querySelector('#os-desktop-icons');
    expect(container).not.toBeNull();
    icons.destroy();
    document.body.removeChild(parent);
  });

  it('should render one icon element per desktop shortcut', async () => {
    const parent = document.createElement('div');
    document.body.appendChild(parent);
    const bus = makeEventBus();
    const icons = new DesktopIcons(parent, bus);
    await icons.init(makeMockVfs());
    const container = parent.querySelector('#os-desktop-icons');
    const items = container?.querySelectorAll('[data-desktop-icon]');
    // 11 shortcuts defined in DESKTOP_SHORTCUTS (includes maistack, maistack-git, and mais-audit)
    expect(items?.length).toBe(11);
    icons.destroy();
    document.body.removeChild(parent);
  });

  it('should emit app:launch with correct appId on icon click', async () => {
    const parent = document.createElement('div');
    document.body.appendChild(parent);
    const bus = makeEventBus();
    const icons = new DesktopIcons(parent, bus);
    await icons.init(makeMockVfs());
    const first = parent.querySelector<HTMLElement>('[data-desktop-icon="terminal"]');
    first?.click();
    expect(bus.emit).toHaveBeenCalledWith('app:launch', expect.objectContaining({ appId: 'terminal' }));
    icons.destroy();
    document.body.removeChild(parent);
  });

  it('should select icon on single click', async () => {
    const parent = document.createElement('div');
    document.body.appendChild(parent);
    const bus = makeEventBus();
    const icons = new DesktopIcons(parent, bus);
    await icons.init(makeMockVfs());
    const first = parent.querySelector<HTMLElement>('[data-desktop-icon="terminal"]');
    first?.click();
    // After click the cell background is set to accent-subtle
    expect(first?.style.background).toBeTruthy();
    icons.destroy();
    document.body.removeChild(parent);
  });

  it('should remove container on destroy', async () => {
    const parent = document.createElement('div');
    document.body.appendChild(parent);
    const bus = makeEventBus();
    const icons = new DesktopIcons(parent, bus);
    await icons.init(makeMockVfs());
    icons.destroy();
    expect(parent.querySelector('#os-desktop-icons')).toBeNull();
    document.body.removeChild(parent);
  });

  it('should not intercept context menu inside app windows', async () => {
    const parent = document.createElement('div');
    document.body.appendChild(parent);

    const appWindow = document.createElement('div');
    appWindow.className = 'os-window';
    parent.appendChild(appWindow);

    const textarea = document.createElement('textarea');
    appWindow.appendChild(textarea);

    const bus = makeEventBus();
    const icons = new DesktopIcons(parent, bus);
    await icons.init(makeMockVfs());

    const event = new MouseEvent('contextmenu', {
      bubbles: true,
      cancelable: true,
      clientX: 120,
      clientY: 80,
    });

    textarea.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(false);
    expect(document.querySelector('.desktop-context-menu-container')).toBeNull();

    icons.destroy();
    document.body.removeChild(parent);
  });
});
