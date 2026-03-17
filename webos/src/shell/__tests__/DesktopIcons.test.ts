// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { DesktopIcons } from '../DesktopIcons';
import { makeMockEventBus, makeMockVFS, createTestParent } from '../../__tests__/utils/testHelpers';

describe('DesktopIcons', () => {
  const makeMockVfs = () => makeMockVFS({
    list: vi.fn().mockResolvedValue({ ok: false }),
    read: vi.fn().mockResolvedValue({ ok: false }),
    readText: vi.fn().mockResolvedValue({ ok: false }),
  });

  it('should create a container element inside parent', async () => {
    const [parent, cleanup] = createTestParent();
    const bus = makeMockEventBus();
    const icons = new DesktopIcons(parent, bus);
    await icons.init(makeMockVfs());
    const container = parent.querySelector('#os-desktop-icons');
    expect(container).not.toBeNull();
    icons.destroy();
    cleanup();
  });

  it('should render one icon element per desktop shortcut', async () => {
    const [parent, cleanup] = createTestParent();
    const bus = makeMockEventBus();
    const icons = new DesktopIcons(parent, bus);
    await icons.init(makeMockVfs());
    const container = parent.querySelector('#os-desktop-icons');
    const items = container?.querySelectorAll('[data-desktop-icon]');
    // 11 shortcuts defined in DESKTOP_SHORTCUTS (includes maistack, maistack-git, and mais-audit)
    expect(items?.length).toBe(11);
    icons.destroy();
    cleanup();
  });

  it('should emit app:launch with correct appId on icon click', async () => {
    const [parent, cleanup] = createTestParent();
    const bus = makeMockEventBus();
    const icons = new DesktopIcons(parent, bus);
    await icons.init(makeMockVfs());
    const first = parent.querySelector<HTMLElement>('[data-desktop-icon="terminal"]');
    first?.click();
    expect(bus.emit).toHaveBeenCalledWith('app:launch', expect.objectContaining({ appId: 'terminal' }));
    icons.destroy();
    cleanup();
  });

  it('should select icon on single click', async () => {
    const [parent, cleanup] = createTestParent();
    const bus = makeMockEventBus();
    const icons = new DesktopIcons(parent, bus);
    await icons.init(makeMockVfs());
    const first = parent.querySelector<HTMLElement>('[data-desktop-icon="terminal"]');
    first?.click();
    // After click the cell background is set to accent-subtle
    expect(first?.style.background).toBeTruthy();
    icons.destroy();
    cleanup();
  });

  it('should remove container on destroy', async () => {
    const [parent, cleanup] = createTestParent();
    const bus = makeMockEventBus();
    const icons = new DesktopIcons(parent, bus);
    await icons.init(makeMockVfs());
    icons.destroy();
    expect(parent.querySelector('#os-desktop-icons')).toBeNull();
    cleanup();
  });

  it('should not intercept context menu inside app windows', async () => {
    const [parent, cleanup] = createTestParent();

    const appWindow = document.createElement('div');
    appWindow.className = 'os-window';
    parent.appendChild(appWindow);

    const textarea = document.createElement('textarea');
    appWindow.appendChild(textarea);

    const bus = makeMockEventBus();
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
    cleanup();
  });
});
