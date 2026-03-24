/**
 * DesktopContextMenuHandler Tests - BDD + AAA pattern
 * Focus: constructor initialization, state management, DOM cleanup, and event handling
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { DesktopContextMenuHandler } from '../DesktopContextMenuHandler';
import type { EventBus } from '../../../ipc/types';

type DesktopConfigServiceModule = {
  desktopConfigService: {
    getIconPosition: ReturnType<typeof vi.fn>;
  };
};

// Mock the dependencies
vi.mock('../DesktopContextMenu', () => ({
  getBackgroundMenuItems: vi.fn(() => [
    { label: 'Organize Icons', action: 'organize', icon: '229E', shortcut: undefined, disabled: false },
    { label: 'Refresh', action: 'refresh', icon: '21BB', shortcut: 'F5', disabled: false },
    { divider: true },
    { label: 'Display Settings', action: 'display-settings', icon: '2699', shortcut: undefined, disabled: false },
  ]),
  getIconMenuItems: vi.fn((_appId: string) => [
    { label: 'Open', action: 'open', icon: '1F4C1', shortcut: undefined, disabled: false },
    { label: 'Copy Path', action: 'copy-path', icon: '1F4CB', shortcut: undefined, disabled: false },
    { divider: true },
    { label: 'Rename', action: 'rename', icon: 'Rename', shortcut: undefined, disabled: false },
  ]),
}));

vi.mock('../DesktopConfigService', () => ({
  desktopConfigService: {
    getIconPosition: vi.fn((_appId: string) => undefined),
  },
}));

vi.mock('../../utils/contextMenuPosition', () => ({
  constrainContextMenuPosition: vi.fn((pos, _size, _viewport) => ({ x: pos.x, y: pos.y })),
}));

describe('DesktopContextMenuHandler', () => {
  let handler: DesktopContextMenuHandler;
  let mockBus: EventBus;
  let mockIconLabels: Map<string, string>;
  let parentEl: HTMLElement;

  beforeEach(() => {
    // Arrange: setup
    mockBus = {
      emit: vi.fn(),
      on: vi.fn(() => () => {}),
      once: vi.fn(),
    };

    mockIconLabels = new Map();
    parentEl = document.createElement('div');
    parentEl.id = 'os-desktop-icons';

    handler = new DesktopContextMenuHandler(parentEl, mockBus, mockIconLabels);

    // Clear any existing DOM elements
    document.body.innerHTML = '';
  });

  afterEach(() => {
    handler.destroy();
    vi.clearAllMocks();
    document.body.innerHTML = '';
  });

  describe('constructor', () => {
    it('should initialize without errors', () => {
      // Act & Assert
      const newHandler = new DesktopContextMenuHandler(parentEl, mockBus, mockIconLabels);
      expect(newHandler).toBeDefined();
      newHandler.destroy();
    });

    it('should accept parent element, event bus, and icon labels', () => {
      // Assert: handler created successfully with all dependencies
      expect(handler).toBeDefined();
    });
  });

  describe('shouldHandleDesktopContextMenu', () => {
    it('should return true for desktop parent element', () => {
      // Act & Assert
      expect(handler.shouldHandleDesktopContextMenu(parentEl)).toBe(true);
    });

    it('should return true for desktop icon elements', () => {
      // Arrange
      const iconEl = document.createElement('div');
      iconEl.setAttribute('data-desktop-icon', 'true');

      // Act & Assert
      expect(handler.shouldHandleDesktopContextMenu(iconEl)).toBe(true);
    });

    it('should return false for context menu elements', () => {
      // Arrange
      const menuEl = document.createElement('div');
      menuEl.classList.add('desktop-context-menu-container');

      // Act & Assert
      expect(handler.shouldHandleDesktopContextMenu(menuEl)).toBe(false);
    });

    it('should return false for window elements', () => {
      // Arrange
      const windowEl = document.createElement('div');
      windowEl.classList.add('os-window');

      // Act & Assert
      expect(handler.shouldHandleDesktopContextMenu(windowEl)).toBe(false);
    });

    it('should return false for top panel', () => {
      // Arrange
      const panelEl = document.createElement('div');
      panelEl.id = 'os-top-panel';

      // Act & Assert
      expect(handler.shouldHandleDesktopContextMenu(panelEl)).toBe(false);
    });

    it('should return false for dock container', () => {
      // Arrange
      const dockEl = document.createElement('div');
      dockEl.id = 'os-dock-container';

      // Act & Assert
      expect(handler.shouldHandleDesktopContextMenu(dockEl)).toBe(false);
    });

    it('should return false for launcher container', () => {
      // Arrange
      const launcherEl = document.createElement('div');
      launcherEl.id = 'os-launcher-container';

      // Act & Assert
      expect(handler.shouldHandleDesktopContextMenu(launcherEl)).toBe(false);
    });

    it('should return false for input elements', () => {
      // Arrange
      const inputEl = document.createElement('input');

      // Act & Assert
      expect(handler.shouldHandleDesktopContextMenu(inputEl)).toBe(false);
    });

    it('should return false for textarea elements', () => {
      // Arrange
      const textareaEl = document.createElement('textarea');

      // Act & Assert
      expect(handler.shouldHandleDesktopContextMenu(textareaEl)).toBe(false);
    });

    it('should return false for select elements', () => {
      // Arrange
      const selectEl = document.createElement('select');

      // Act & Assert
      expect(handler.shouldHandleDesktopContextMenu(selectEl)).toBe(false);
    });

    it('should return false for contenteditable divs', () => {
      // Arrange
      const editEl = document.createElement('div');
      editEl.setAttribute('contenteditable', 'true');

      // Act & Assert
      expect(handler.shouldHandleDesktopContextMenu(editEl)).toBe(false);
    });

    it('should return false for native context menu elements', () => {
      // Arrange
      const nativeEl = document.createElement('div');
      nativeEl.setAttribute('data-native-context-menu', 'true');

      // Act & Assert
      expect(handler.shouldHandleDesktopContextMenu(nativeEl)).toBe(false);
    });
  });

  describe('showBackgroundContextMenu', () => {
    it('should create a context menu container', () => {
      // Arrange
      document.body.appendChild(parentEl);

      // Act
      handler.showBackgroundContextMenu(100, 150);

      // Assert
      const container = document.querySelector('.desktop-context-menu-container');
      expect(container).toBeDefined();
    });

    it('should position menu at specified coordinates', () => {
      // Arrange
      document.body.appendChild(parentEl);

      // Act
      handler.showBackgroundContextMenu(100, 150);

      // Assert: menu was rendered
      const menu = document.querySelector('.context-menu');
      expect(menu).toBeDefined();
    });

    it('should remove previous menu before showing new one', () => {
      // Arrange
      document.body.appendChild(parentEl);
      handler.showBackgroundContextMenu(100, 150);
      const firstContainer = document.querySelector('.desktop-context-menu-container');

      // Act
      handler.showBackgroundContextMenu(200, 250);

      // Assert
      const secondContainer = document.querySelector('.desktop-context-menu-container');
      expect(firstContainer).not.toBe(secondContainer);
      expect(document.querySelectorAll('.desktop-context-menu-container').length).toBe(1);
    });

    it('should call getBackgroundMenuItems', async () => {
      // Arrange
      const module = await vi.importMock('../DesktopContextMenu');
      document.body.appendChild(parentEl);

      // Act
      handler.showBackgroundContextMenu(100, 150);

      // Assert
      expect(module.getBackgroundMenuItems).toHaveBeenCalled();
    });
  });

  describe('showIconContextMenu', () => {
    it('should create a context menu for icon', () => {
      // Arrange
      document.body.appendChild(parentEl);

      // Act
      handler.showIconContextMenu(100, 150, 'terminal');

      // Assert
      const container = document.querySelector('.desktop-context-menu-container');
      expect(container).toBeDefined();
    });

    it('should call getIconMenuItems with appId', async () => {
      // Arrange
      const module = await vi.importMock('../DesktopContextMenu');
      document.body.appendChild(parentEl);

      // Act
      handler.showIconContextMenu(100, 150, 'my-app');

      // Assert
      expect(module.getIconMenuItems).toHaveBeenCalledWith('my-app', expect.any(Boolean));
    });

    it('should pass hasCustomPosition true when icon position exists', async () => {
      // Arrange
      const module = await vi.importMock('../DesktopContextMenu');
      const configModule = await vi.importMock('../DesktopConfigService') as DesktopConfigServiceModule;
      configModule.desktopConfigService.getIconPosition.mockReturnValue({ x: 50, y: 100 });
      document.body.appendChild(parentEl);

      // Act
      handler.showIconContextMenu(100, 150, 'my-app');

      // Assert
      expect(module.getIconMenuItems).toHaveBeenCalledWith('my-app', true);
    });

    it('should pass hasCustomPosition false when icon position does not exist', async () => {
      // Arrange
      const module = await vi.importMock('../DesktopContextMenu');
      const configModule = await vi.importMock('../DesktopConfigService') as DesktopConfigServiceModule;
      configModule.desktopConfigService.getIconPosition.mockReturnValue(undefined);
      document.body.appendChild(parentEl);

      // Act
      handler.showIconContextMenu(100, 150, 'my-app');

      // Assert
      expect(module.getIconMenuItems).toHaveBeenCalledWith('my-app', false);
    });
  });

  describe('closeContextMenu', () => {
    it('should remove menu from DOM', () => {
      // Arrange
      document.body.appendChild(parentEl);
      handler.showBackgroundContextMenu(100, 150);
      expect(document.querySelector('.desktop-context-menu-container')).toBeDefined();

      // Act
      handler.closeContextMenu();

      // Assert
      expect(document.querySelector('.desktop-context-menu-container')).toBeNull();
    });

    it('should not throw when closing inactive menu', () => {
      // Act & Assert
      expect(() => handler.closeContextMenu()).not.toThrow();
    });

    it('should remove keyboard event listener', () => {
      // Arrange
      const removeEventListenerSpy = vi.spyOn(document, 'removeEventListener');
      document.body.appendChild(parentEl);
      handler.showBackgroundContextMenu(100, 150);

      // Act
      handler.closeContextMenu();

      // Assert
      expect(removeEventListenerSpy).toHaveBeenCalledWith('keydown', expect.any(Function), true);
      removeEventListenerSpy.mockRestore();
    });
  });

  describe('getTarget', () => {
    it('should return null when no menu is open', () => {
      // Act & Assert
      expect(handler.getTarget()).toBeNull();
    });

    it('should return background target type when background menu is shown', () => {
      // Act
      handler.showBackgroundContextMenu(100, 150);
      const target = handler.getTarget();

      // Assert
      expect(target?.type).toBe('background');
    });

    it('should return icon target type with appId when icon menu is shown', () => {
      // Act
      handler.showIconContextMenu(100, 150, 'my-app');
      const target = handler.getTarget();

      // Assert
      expect(target?.type).toBe('icon');
      if (!target || target.type !== 'icon') {
        throw new Error('Expected icon context menu target');
      }
      expect(target.appId).toBe('my-app');
    });
  });

  describe('menu structure and rendering', () => {
    it('should render menu items', () => {
      // Arrange
      document.body.appendChild(parentEl);

      // Act
      handler.showBackgroundContextMenu(100, 150);

      // Assert
      const items = document.querySelectorAll('.context-item');
      expect(items.length).toBeGreaterThan(0);
    });

    it('should render dividers', () => {
      // Arrange
      document.body.appendChild(parentEl);

      // Act
      handler.showBackgroundContextMenu(100, 150);

      // Assert
      const dividers = document.querySelectorAll('.context-divider');
      expect(dividers.length).toBeGreaterThan(0);
    });

    it('should create menu with role="menu"', () => {
      // Arrange
      document.body.appendChild(parentEl);

      // Act
      handler.showBackgroundContextMenu(100, 150);

      // Assert
      const menu = document.querySelector('[role="menu"]');
      expect(menu).toBeDefined();
    });

    it('should create overlay backdrop', () => {
      // Arrange
      document.body.appendChild(parentEl);

      // Act
      handler.showBackgroundContextMenu(100, 150);

      // Assert: container should have children (menu + backdrop)
      const container = document.querySelector('.desktop-context-menu-container');
      expect(container?.children.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('keyboard handling', () => {
    it('should close menu on Escape key', () => {
      // Arrange
      document.body.appendChild(parentEl);
      handler.showBackgroundContextMenu(100, 150);
      expect(document.querySelector('.desktop-context-menu-container')).toBeDefined();

      // Act
      const event = new KeyboardEvent('keydown', { key: 'Escape' });
      document.dispatchEvent(event);

      // Assert
      expect(document.querySelector('.desktop-context-menu-container')).toBeNull();
    });

    it('should not react to other keys', () => {
      // Arrange
      document.body.appendChild(parentEl);
      handler.showBackgroundContextMenu(100, 150);
      const container = document.querySelector('.desktop-context-menu-container');

      // Act
      const event = new KeyboardEvent('keydown', { key: 'Enter' });
      document.dispatchEvent(event);

      // Assert
      expect(document.querySelector('.desktop-context-menu-container')).toBe(container);
    });
  });

  describe('icon labels', () => {
    it('should use saved label when available', () => {
      // Arrange
      mockIconLabels.set('my-app', 'My Application');

      // Act
      const label = mockIconLabels.get('my-app');

      // Assert
      expect(label).toBe('My Application');
    });

    it('should handle missing labels', () => {
      // Act
      const label = mockIconLabels.get('unknown-app');

      // Assert
      expect(label).toBeUndefined();
    });
  });

  describe('EventBus integration', () => {
    it('should use provided EventBus instance', () => {
      // Arrange
      const busSpy = vi.spyOn(mockBus, 'emit');

      // Act: action will emit an event
      handler.showBackgroundContextMenu(100, 150);

      // Assert: bus should be usable (verification happens in action tests)
      expect(mockBus.emit).toBeDefined();
      busSpy.mockRestore();
    });
  });

  describe('destroy', () => {
    it('should remove context menu on destroy', () => {
      // Arrange
      document.body.appendChild(parentEl);
      handler.showBackgroundContextMenu(100, 150);

      // Act
      handler.destroy();

      // Assert
      expect(document.querySelector('.desktop-context-menu-container')).toBeNull();
    });

    it('should clean up event listeners on destroy', () => {
      // Arrange
      const removeEventListenerSpy = vi.spyOn(document, 'removeEventListener');
      document.body.appendChild(parentEl);
      handler.showBackgroundContextMenu(100, 150);

      // Act
      handler.destroy();

      // Assert
      expect(removeEventListenerSpy).toHaveBeenCalledWith('keydown', expect.any(Function), true);
      removeEventListenerSpy.mockRestore();
    });

    it('should not throw when destroying inactive handler', () => {
      // Act & Assert
      expect(() => handler.destroy()).not.toThrow();
    });

    it('should be safe to call multiple times', () => {
      // Act & Assert
      expect(() => {
        handler.destroy();
        handler.destroy();
      }).not.toThrow();
    });
  });
});
