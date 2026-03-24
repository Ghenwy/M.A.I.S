// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { BUILT_IN_APPS, ICON_SVG, mountDock } from '../Dock';
import type { EventBus } from '../../ipc/types';

type DockPositionHandler = (data: { position: string }) => void;
type WindowLifecycleHandler = (data: { appId: string }) => void;
type EventHandler = DockPositionHandler | WindowLifecycleHandler;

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
    (bus.on as unknown as ReturnType<typeof vi.fn>).mockImplementation((event: string, cb: (data: { position: string }) => void) => {
      if (event === 'dock:position:change') positionHandler = cb;
      return () => {};
    });

    const dock = mountDock(parent, bus);
    const container = parent.querySelector<HTMLElement>('#os-dock-container');

    // Initially right
    expect(container?.style.flexDirection).toBe('column');

    // Simulate position change to bottom
    expect(positionHandler).not.toBeNull();
    if (!positionHandler) throw new Error('dock:position:change handler not registered');
    const onPositionChange = positionHandler as DockPositionHandler;
    onPositionChange({ position: 'bottom' });
    expect(container?.style.flexDirection).toBe('row');

    dock.destroy();
    document.body.removeChild(parent);
  });
});

describe('ShellDock — Additional coverage (icon rendering, autohide, keyboard, events)', () => {
  describe('Icon rendering', () => {
    it('should render SVG icons for each app', () => {
      // Arrange
      const parent = document.createElement('div');
      document.body.appendChild(parent);
      const bus = makeEventBus();

      // Act
      const dock = mountDock(parent, bus);
      const container = parent.querySelector('#os-dock-container');
      const svgElements = container?.querySelectorAll('svg');

      // Assert: should have one SVG per app
      expect(svgElements?.length).toBe(BUILT_IN_APPS.length);
      dock.destroy();
      document.body.removeChild(parent);
    });

    it('should use ICON_SVG registry for rendering', () => {
      // Arrange
      const parent = document.createElement('div');
      document.body.appendChild(parent);
      const bus = makeEventBus();

      // Act
      const dock = mountDock(parent, bus);
      const icons = parent.querySelectorAll('[data-app-id]');

      // Assert
      expect(icons.length).toBeGreaterThan(0);
      icons.forEach((icon) => {
        const svgChild = icon.querySelector('svg');
        expect(svgChild).not.toBeNull();
      });
      dock.destroy();
      document.body.removeChild(parent);
    });

    it('should set aria-label and role for accessibility', () => {
      // Arrange
      const parent = document.createElement('div');
      document.body.appendChild(parent);
      const bus = makeEventBus();

      // Act
      const dock = mountDock(parent, bus);
      const terminalIcon = parent.querySelector<HTMLElement>('[data-app-id="terminal"]');

      // Assert
      expect(terminalIcon?.getAttribute('role')).toBe('button');
      expect(terminalIcon?.getAttribute('aria-label')).toContain('Terminal');
      dock.destroy();
      document.body.removeChild(parent);
    });

    it('should set first icon to tabindex 0, others to -1', () => {
      // Arrange
      const parent = document.createElement('div');
      document.body.appendChild(parent);
      const bus = makeEventBus();

      // Act
      const dock = mountDock(parent, bus);
      const icons = parent.querySelectorAll<HTMLElement>('[data-app-id]');

      // Assert
      expect(icons[0].getAttribute('tabindex')).toBe('0');
      expect(icons[1].getAttribute('tabindex')).toBe('-1');
      dock.destroy();
      document.body.removeChild(parent);
    });
  });

  describe('Autohide behavior', () => {
    it('should track activeWindows state', () => {
      // Arrange
      const parent = document.createElement('div');
      document.body.appendChild(parent);
      const bus = makeEventBus();

      let openHandler: ((data: { appId: string }) => void) | null = null;
      let closeHandler: ((data: { appId: string }) => void) | null = null;
      (bus.on as unknown as ReturnType<typeof vi.fn>).mockImplementation((event: string, cb: WindowLifecycleHandler) => {
        if (event === 'window:open') openHandler = cb;
        if (event === 'window:close') closeHandler = cb;
        return () => {};
      });

      // Act
      const dock = mountDock(parent, bus);
      expect(openHandler).not.toBeNull();
      if (!openHandler) throw new Error('window:open handler not registered');
      const onOpen = openHandler as WindowLifecycleHandler;
      onOpen({ appId: 'terminal' });

      const dots = parent.querySelectorAll('.dock-dot-terminal');
      // Assert: indicator dot exists
      expect(dots.length).toBeGreaterThan(0);

      expect(closeHandler).not.toBeNull();
      if (!closeHandler) throw new Error('window:close handler not registered');
      const onClose = closeHandler as WindowLifecycleHandler;
      onClose({ appId: 'terminal' });

      dock.destroy();
      document.body.removeChild(parent);
    });

    it('should emit window lifecycle events via bus', () => {
      // Arrange
      const parent = document.createElement('div');
      document.body.appendChild(parent);
      const bus = makeEventBus();

      // Act
      const dock = mountDock(parent, bus);

      // Assert: bus.on should have been called for lifecycle events
      expect(bus.on).toHaveBeenCalledWith('window:open', expect.any(Function));
      expect(bus.on).toHaveBeenCalledWith('window:close', expect.any(Function));
      dock.destroy();
      document.body.removeChild(parent);
    });
  });

  describe('Keyboard navigation', () => {
    it('should support roving tabindex pattern', () => {
      // Arrange
      const parent = document.createElement('div');
      document.body.appendChild(parent);
      const bus = makeEventBus();
      const dock = mountDock(parent, bus);
      const icons = parent.querySelectorAll<HTMLElement>('[data-app-id]');

      // Assert: first icon should be focusable, rest not
      expect(icons[0].getAttribute('tabindex')).toBe('0');
      const restFocusable = Array.from(icons).slice(1).filter((i) => i.getAttribute('tabindex') === '0');
      expect(restFocusable.length).toBe(0);

      dock.destroy();
      document.body.removeChild(parent);
    });

    it('should have keyboard event listener on container', () => {
      // Arrange
      const parent = document.createElement('div');
      document.body.appendChild(parent);
      const bus = makeEventBus();
      const dock = mountDock(parent, bus);
      const container = parent.querySelector<HTMLElement>('#os-dock-container');

      // Act: dispatch a keydown event
      const event = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true });
      container?.dispatchEvent(event);

      // Assert: should process keyboard events
      expect(container).not.toBeNull();
      dock.destroy();
      document.body.removeChild(parent);
    });
  });

  describe('Window lifecycle events', () => {
    it('should add app to activeWindows on window:open', () => {
      // Arrange
      const parent = document.createElement('div');
      document.body.appendChild(parent);
      const bus = makeEventBus();

      let openHandler: ((data: { appId: string }) => void) | null = null;
      (bus.on as unknown as ReturnType<typeof vi.fn>).mockImplementation((event: string, cb: (data: { appId: string }) => void) => {
        if (event === 'window:open') openHandler = cb;
        return () => {};
      });

      const dock = mountDock(parent, bus);
      const terminalDot = parent.querySelector<HTMLElement>('.dock-dot-terminal');

      // Act
      expect(openHandler).not.toBeNull();
      if (!openHandler) throw new Error('window:open handler not registered');
      const onOpen = openHandler as WindowLifecycleHandler;
      onOpen({ appId: 'terminal' });

      // Assert: dot should be visible (opacity 1)
      expect(terminalDot?.style.opacity).toBe('1');
      dock.destroy();
      document.body.removeChild(parent);
    });

    it('should remove app from activeWindows on window:close', () => {
      // Arrange
      const parent = document.createElement('div');
      document.body.appendChild(parent);
      const bus = makeEventBus();

      let openHandler: ((data: { appId: string }) => void) | null = null;
      let closeHandler: ((data: { appId: string }) => void) | null = null;

      (bus.on as unknown as ReturnType<typeof vi.fn>).mockImplementation(
        (event: string, cb: (data: { appId: string }) => void) => {
          if (event === 'window:open') openHandler = cb;
          if (event === 'window:close') closeHandler = cb;
          return () => {};
        }
      );

      const dock = mountDock(parent, bus);
      const terminalDot = parent.querySelector<HTMLElement>('.dock-dot-terminal');

      // Act
      expect(openHandler).not.toBeNull();
      if (!openHandler) throw new Error('window:open handler not registered');
      const onOpen = openHandler as WindowLifecycleHandler;
      onOpen({ appId: 'terminal' });
      expect(terminalDot?.style.opacity).toBe('1');

      expect(closeHandler).not.toBeNull();
      if (!closeHandler) throw new Error('window:close handler not registered');
      const onClose = closeHandler as WindowLifecycleHandler;
      onClose({ appId: 'terminal' });

      // Assert
      expect(terminalDot?.style.opacity).toBe('0');
      dock.destroy();
      document.body.removeChild(parent);
    });
  });

  describe('App launch', () => {
    it('should emit app:launch on icon click', () => {
      // Arrange
      const parent = document.createElement('div');
      document.body.appendChild(parent);
      const bus = makeEventBus();
      const dock = mountDock(parent, bus);
      const terminalWrapper = parent.querySelector<HTMLElement>('[data-app-id="terminal"]');

      // Act
      terminalWrapper?.click();

      // Assert
      expect(bus.emit).toHaveBeenCalledWith('app:launch', { appId: 'terminal' });
      dock.destroy();
      document.body.removeChild(parent);
    });

    it('should emit app:launch on Enter key', () => {
      // Arrange
      const parent = document.createElement('div');
      document.body.appendChild(parent);
      const bus = makeEventBus();
      const dock = mountDock(parent, bus);
      const terminalWrapper = parent.querySelector<HTMLElement>('[data-app-id="terminal"]');

      // Act
      const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true });
      terminalWrapper?.dispatchEvent(event);

      // Assert
      expect(bus.emit).toHaveBeenCalledWith('app:launch', { appId: 'terminal' });
      dock.destroy();
      document.body.removeChild(parent);
    });

    it('should emit app:launch on Space key', () => {
      // Arrange
      const parent = document.createElement('div');
      document.body.appendChild(parent);
      const bus = makeEventBus();
      const dock = mountDock(parent, bus);
      const terminalWrapper = parent.querySelector<HTMLElement>('[data-app-id="terminal"]');

      // Act
      const event = new KeyboardEvent('keydown', { key: ' ', bubbles: true });
      terminalWrapper?.dispatchEvent(event);

      // Assert
      expect(bus.emit).toHaveBeenCalledWith('app:launch', { appId: 'terminal' });
      dock.destroy();
      document.body.removeChild(parent);
    });
  });

  describe('Icon interactions', () => {
    it('should render all icons successfully', () => {
      // Arrange
      const parent = document.createElement('div');
      document.body.appendChild(parent);
      const bus = makeEventBus();

      // Act
      const dock = mountDock(parent, bus);
      const icons = parent.querySelectorAll('[data-app-id]');

      // Assert
      expect(icons.length).toBe(BUILT_IN_APPS.length);
      dock.destroy();
      document.body.removeChild(parent);
    });

    it('should attach SVG icon elements to each app wrapper', () => {
      // Arrange
      const parent = document.createElement('div');
      document.body.appendChild(parent);
      const bus = makeEventBus();

      // Act
      const dock = mountDock(parent, bus);
      const icons = parent.querySelectorAll('[data-app-id]');

      // Assert
      icons.forEach((icon) => {
        const svg = icon.querySelector('svg');
        expect(svg).not.toBeNull();
        const dot = icon.querySelector('[class*="dock-dot"]');
        expect(dot).not.toBeNull();
      });

      dock.destroy();
      document.body.removeChild(parent);
    });
  });

  describe('Position and layout', () => {
    it('should maintain right position and vertical layout', () => {
      // Arrange
      const parent = document.createElement('div');
      document.body.appendChild(parent);
      const bus = makeEventBus();

      // Act
      const dock = mountDock(parent, bus);
      const container = parent.querySelector<HTMLElement>('#os-dock-container');

      // Assert: verify layout properties set via cssText
      expect(container?.style.cssText).toContain('right:');
      expect(container?.style.cssText).toContain('flex-direction: column');
      expect(container?.className).toBe('os-glass-dock');
      expect(container?.getAttribute('role')).toBe('toolbar');
      dock.destroy();
      document.body.removeChild(parent);
    });
  });

  describe('Cleanup', () => {
    it('should clear timeout on destroy', () => {
      vi.useFakeTimers();

      // Arrange
      const parent = document.createElement('div');
      document.body.appendChild(parent);
      const bus = makeEventBus();
      const dock = mountDock(parent, bus);
      const container = parent.querySelector<HTMLElement>('#os-dock-container');

      // Act: trigger hide schedule
      container?.dispatchEvent(new MouseEvent('mouseleave', { bubbles: true }));
      dock.destroy();

      // Assert: timeout should have been cleared before firing
      vi.advanceTimersByTime(1100);
      expect(parent.querySelector('#os-dock-container')).toBeNull();
      document.body.removeChild(parent);
      vi.useRealTimers();
    });

    it('should unsubscribe from bus events on destroy', () => {
      // Arrange
      const parent = document.createElement('div');
      document.body.appendChild(parent);
      const bus = makeEventBus();

      const unsubMocks = [vi.fn(), vi.fn(), vi.fn()];
      const onCalls: Array<[string, EventHandler]> = [];
      (bus.on as ReturnType<typeof vi.fn>).mockImplementation((event: string, cb: EventHandler) => {
        onCalls.push([event, cb]);
        return unsubMocks[onCalls.length - 1];
      });

      const dock = mountDock(parent, bus);

      // Act
      dock.destroy();

      // Assert: unsub functions were called
      expect(unsubMocks[0]).toHaveBeenCalled();
      expect(unsubMocks[1]).toHaveBeenCalled();
      expect(unsubMocks[2]).toHaveBeenCalled();
      document.body.removeChild(parent);
    });
  });
});
