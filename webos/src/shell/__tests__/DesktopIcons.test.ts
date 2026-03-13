// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { DesktopIcons } from '../DesktopIcons';
import type { EventBus } from '../../ipc/types';

function makeEventBus(): EventBus {
  return {
    emit: vi.fn(),
    on: vi.fn().mockReturnValue(() => {}),
    once: vi.fn(),
  } as unknown as EventBus;
}

describe('DesktopIcons', () => {
  it('should create a container element inside parent', () => {
    const parent = document.createElement('div');
    document.body.appendChild(parent);
    const bus = makeEventBus();
    const icons = new DesktopIcons(parent, bus);
    expect(parent.querySelector('#os-desktop-icons')).not.toBeNull();
    icons.destroy();
    document.body.removeChild(parent);
  });

  it('should render one icon element per desktop shortcut', () => {
    const parent = document.createElement('div');
    document.body.appendChild(parent);
    const bus = makeEventBus();
    const icons = new DesktopIcons(parent, bus);
    const container = parent.querySelector('#os-desktop-icons');
    const items = container?.querySelectorAll('[data-desktop-icon]');
    // 10 shortcuts defined in DESKTOP_SHORTCUTS (includes maistack + maistack-git added in SP-04)
    expect(items?.length).toBe(10);
    icons.destroy();
    document.body.removeChild(parent);
  });

  it('should emit app:launch with correct appId on icon dblclick', () => {
    const parent = document.createElement('div');
    document.body.appendChild(parent);
    const bus = makeEventBus();
    const icons = new DesktopIcons(parent, bus);
    const first = parent.querySelector<HTMLElement>('[data-desktop-icon="terminal"]');
    first?.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    expect(bus.emit).toHaveBeenCalledWith('app:launch', expect.objectContaining({ appId: 'terminal' }));
    icons.destroy();
    document.body.removeChild(parent);
  });

  it('should select icon on single click', () => {
    const parent = document.createElement('div');
    document.body.appendChild(parent);
    const bus = makeEventBus();
    const icons = new DesktopIcons(parent, bus);
    const first = parent.querySelector<HTMLElement>('[data-desktop-icon="terminal"]');
    first?.click();
    // After click the cell background is set to accent-subtle
    expect(first?.style.background).toBeTruthy();
    icons.destroy();
    document.body.removeChild(parent);
  });

  it('should remove container on destroy', () => {
    const parent = document.createElement('div');
    document.body.appendChild(parent);
    const bus = makeEventBus();
    const icons = new DesktopIcons(parent, bus);
    icons.destroy();
    expect(parent.querySelector('#os-desktop-icons')).toBeNull();
    document.body.removeChild(parent);
  });
});
