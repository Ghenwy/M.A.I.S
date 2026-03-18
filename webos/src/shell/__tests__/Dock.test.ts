// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { BUILT_IN_APPS, ICON_SVG, mountDock } from '../Dock';
import type { EventBus } from '../../ipc/types';

function makeEventBus(): EventBus {
  return {
    emit: vi.fn(),
    on: vi.fn().mockReturnValue(() => {}),
    once: vi.fn(),
    // off is called by ShellDock.destroy() — not in the interface but used at runtime
    off: vi.fn(),
  } as unknown as EventBus;
}

describe('BUILT_IN_APPS', () => {
  it('should have exactly 11 entries (includes maistack + maistack-git + mais-audit)', () => {
    expect(BUILT_IN_APPS).toHaveLength(11);
  });

  it('should include terminal app', () => {
    expect(BUILT_IN_APPS.some((a) => a.id === 'terminal')).toBe(true);
  });

  it('should include preferences app', () => {
    expect(BUILT_IN_APPS.some((a) => a.id === 'preferences')).toBe(true);
  });

  it('should include mais-dashboard app', () => {
    expect(BUILT_IN_APPS.some((a) => a.id === 'mais-dashboard')).toBe(true);
  });

  it('should have all required fields on each manifest', () => {
    for (const app of BUILT_IN_APPS) {
      expect(app.id).toBeTruthy();
      expect(app.name).toBeTruthy();
      expect(app.icon).toBeTruthy();
      expect(app.entrypoint).toBeTruthy();
      expect(app.windowDefaults).toBeDefined();
    }
  });
});

describe('ICON_SVG', () => {
  it('should have SVG keys for every BUILT_IN_APPS icon', () => {
    for (const app of BUILT_IN_APPS) {
      expect(ICON_SVG).toHaveProperty(app.icon);
    }
  });

  it('should contain valid SVG strings (starting with <svg)', () => {
    for (const [, svg] of Object.entries(ICON_SVG)) {
      expect(svg.trim().startsWith('<svg')).toBe(true);
    }
  });
});

describe('mountDock', () => {
  it('should create a dock container element in the parent', () => {
    const parent = document.createElement('div');
    document.body.appendChild(parent);
    const bus = makeEventBus();
    const dock = mountDock(parent, bus);
    expect(parent.querySelector('#os-dock-container')).not.toBeNull();
    dock.destroy();
    document.body.removeChild(parent);
  });

  it('should render one icon wrapper per app', () => {
    const parent = document.createElement('div');
    document.body.appendChild(parent);
    const bus = makeEventBus();
    const dock = mountDock(parent, bus);
    const container = parent.querySelector('#os-dock-container');
    // Each app renders a [data-app-id] wrapper
    const icons = container?.querySelectorAll('[data-app-id]');
    expect(icons?.length).toBe(BUILT_IN_APPS.length);
    dock.destroy();
    document.body.removeChild(parent);
  });

  it('should emit app:launch on icon click', () => {
    const parent = document.createElement('div');
    document.body.appendChild(parent);
    const bus = makeEventBus();
    const dock = mountDock(parent, bus);
    const first = parent.querySelector<HTMLElement>('[data-app-id]');
    first?.click();
    expect(bus.emit).toHaveBeenCalledWith('app:launch', expect.objectContaining({ appId: BUILT_IN_APPS[0].id }));
    dock.destroy();
    document.body.removeChild(parent);
  });

  it('should remove container on destroy', () => {
    const parent = document.createElement('div');
    document.body.appendChild(parent);
    const bus = makeEventBus();
    const dock = mountDock(parent, bus);
    dock.destroy();
    expect(parent.querySelector('#os-dock-container')).toBeNull();
    document.body.removeChild(parent);
  });

  it('should default to right position with vertical layout', () => {
    const parent = document.createElement('div');
    document.body.appendChild(parent);
    const bus = makeEventBus();
    const dock = mountDock(parent, bus);
    const container = parent.querySelector<HTMLElement>('#os-dock-container');
    expect(container?.style.flexDirection).toBe('column');
    expect(container?.style.right).toBe('var(--os-space-3)');
    expect(container?.style.top).toBe('50%');
    dock.destroy();
    document.body.removeChild(parent);
  });

  it('should accept bottom position and use horizontal layout', () => {
    const parent = document.createElement('div');
    document.body.appendChild(parent);
    const bus = makeEventBus();
    const dock = mountDock(parent, bus, undefined, 'bottom');
    const container = parent.querySelector<HTMLElement>('#os-dock-container');
    expect(container?.style.flexDirection).toBe('row');
    expect(container?.style.bottom).toBe('var(--os-space-3)');
    expect(container?.style.left).toBe('50%');
    dock.destroy();
    document.body.removeChild(parent);
  });

  it('should respond to dock:position:change bus event', () => {
    const parent = document.createElement('div');
    document.body.appendChild(parent);
    const bus = makeEventBus();

    // Capture the position change handler
    let positionHandler: ((data: { position: string }) => void) | null = null;
    (bus.on as ReturnType<typeof vi.fn>).mockImplementation((event: string, cb: (data: { position: string }) => void) => {
      if (event === 'dock:position:change') positionHandler = cb;
      return () => {};
    });

    const dock = mountDock(parent, bus);
    const container = parent.querySelector<HTMLElement>('#os-dock-container');

    // Initially right
    expect(container?.style.flexDirection).toBe('column');

    // Simulate position change to bottom
    positionHandler?.({ position: 'bottom' });
    expect(container?.style.flexDirection).toBe('row');

    dock.destroy();
    document.body.removeChild(parent);
  });
});
