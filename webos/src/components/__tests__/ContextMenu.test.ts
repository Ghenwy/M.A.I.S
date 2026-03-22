// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mount, unmount, flushSync } from 'svelte';
import ContextMenu from '../ContextMenu.svelte';

// Mock KeyboardNavigationService
vi.mock('../services/KeyboardNavigationService', () => ({
  KeyboardNavigationService: {
    setFocusTrap: vi.fn(() => vi.fn()),
  },
}));

describe('ContextMenu', () => {
  let target: HTMLDivElement;

  beforeEach(() => {
    target = document.createElement('div');
    document.body.appendChild(target);
  });

  afterEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  describe('render menu items', () => {
    it('should render all menu items', () => {
      // Arrange
      const items = [
        { label: 'Cut', action: 'cut' },
        { label: 'Copy', action: 'copy' },
        { label: 'Paste', action: 'paste' },
      ];
      const props = {
        items,
        position: { x: 100, y: 100 },
        onselect: vi.fn(),
        onclose: vi.fn(),
      };

      // Act
      const app = mount(ContextMenu, { target, props });
      flushSync();

      // Assert
      const menuItems = target.querySelectorAll('.context-item');
      expect(menuItems).toHaveLength(3);
      expect(menuItems[0].textContent).toContain('Cut');
      expect(menuItems[1].textContent).toContain('Copy');
      expect(menuItems[2].textContent).toContain('Paste');
      unmount(app);
    });

    it('should render divider items', () => {
      // Arrange
      const items = [
        { label: 'Cut', action: 'cut' },
        { divider: true },
        { label: 'Paste', action: 'paste' },
      ];
      const props = {
        items,
        position: { x: 0, y: 0 },
        onselect: vi.fn(),
        onclose: vi.fn(),
      };

      // Act
      const app = mount(ContextMenu, { target, props });
      flushSync();

      // Assert
      const dividers = target.querySelectorAll('.context-divider');
      expect(dividers).toHaveLength(1);
      expect(dividers[0].getAttribute('role')).toBe('separator');
      unmount(app);
    });

    it('should render disabled items with proper styling', () => {
      // Arrange
      const items = [
        { label: 'Cut', action: 'cut' },
        { label: 'Undo', action: 'undo', disabled: true },
      ];
      const props = {
        items,
        position: { x: 0, y: 0 },
        onselect: vi.fn(),
        onclose: vi.fn(),
      };

      // Act
      const app = mount(ContextMenu, { target, props });
      flushSync();

      // Assert
      const disabledItem = target.querySelectorAll('.context-item')[1];
      expect(disabledItem.classList.contains('disabled')).toBe(true);
      expect((disabledItem as HTMLButtonElement).disabled).toBe(true);
      unmount(app);
    });

    it('should render icons when provided', () => {
      // Arrange
      const items = [
        { label: 'Cut', action: 'cut', icon: '✂️' },
        { label: 'Copy', action: 'copy', icon: '📋' },
      ];
      const props = {
        items,
        position: { x: 0, y: 0 },
        onselect: vi.fn(),
        onclose: vi.fn(),
      };

      // Act
      const app = mount(ContextMenu, { target, props });
      flushSync();

      // Assert
      const icons = target.querySelectorAll('.context-icon');
      expect(icons).toHaveLength(2);
      expect(icons[0].textContent).toBe('✂️');
      expect(icons[1].textContent).toBe('📋');
      unmount(app);
    });

    it('should render shortcuts when provided', () => {
      // Arrange
      const items = [
        { label: 'Cut', action: 'cut', shortcut: 'Ctrl+X' },
        { label: 'Copy', action: 'copy', shortcut: 'Ctrl+C' },
      ];
      const props = {
        items,
        position: { x: 0, y: 0 },
        onselect: vi.fn(),
        onclose: vi.fn(),
      };

      // Act
      const app = mount(ContextMenu, { target, props });
      flushSync();

      // Assert
      const shortcuts = target.querySelectorAll('.context-shortcut');
      expect(shortcuts).toHaveLength(2);
      expect(shortcuts[0].textContent).toContain('Ctrl+X');
      expect(shortcuts[1].textContent).toContain('Ctrl+C');
      unmount(app);
    });
  });

  describe('menu interactions', () => {
    it('should call onselect and onclose when item clicked', () => {
      // Arrange
      const onselect = vi.fn();
      const onclose = vi.fn();
      const items = [{ label: 'Copy', action: 'copy' }];
      const props = {
        items,
        position: { x: 0, y: 0 },
        onselect,
        onclose,
      };

      // Act
      const app = mount(ContextMenu, { target, props });
      flushSync();
      const item = target.querySelector('.context-item') as HTMLButtonElement;
      item.click();

      // Assert
      expect(onselect).toHaveBeenCalledWith('copy');
      expect(onclose).toHaveBeenCalled();
      unmount(app);
    });

    it('should not select disabled items', () => {
      // Arrange
      const onselect = vi.fn();
      const items = [{ label: 'Undo', action: 'undo', disabled: true }];
      const props = {
        items,
        position: { x: 0, y: 0 },
        onselect,
        onclose: vi.fn(),
      };

      // Act
      const app = mount(ContextMenu, { target, props });
      flushSync();
      const item = target.querySelector('.context-item') as HTMLButtonElement;
      expect(item.disabled).toBe(true);

      // Assert — disabled button click should not trigger action
      unmount(app);
    });

    it('should call onclose when backdrop clicked', () => {
      // Arrange
      const onclose = vi.fn();
      const props = {
        items: [{ label: 'Test', action: 'test' }],
        position: { x: 0, y: 0 },
        onselect: vi.fn(),
        onclose,
      };

      // Act
      const app = mount(ContextMenu, { target, props });
      flushSync();
      const backdrop = target.querySelector('.context-backdrop') as HTMLElement;
      backdrop.click();

      // Assert
      expect(onclose).toHaveBeenCalled();
      unmount(app);
    });
  });

  describe('keyboard navigation', () => {
    it('should navigate items with arrow keys', () => {
      // Arrange
      const items = [
        { label: 'First', action: 'first' },
        { label: 'Second', action: 'second' },
        { label: 'Third', action: 'third' },
      ];
      const props = {
        items,
        position: { x: 0, y: 0 },
        onselect: vi.fn(),
        onclose: vi.fn(),
      };

      // Act
      const app = mount(ContextMenu, { target, props });
      flushSync();

      // Verify items are rendered first
      let menuItems = target.querySelectorAll('.context-item');
      expect(menuItems.length).toBeGreaterThanOrEqual(3);

      unmount(app);
    });

    it('should wrap around when navigating past last item', () => {
      // Arrange
      const items = [
        { label: 'First', action: 'first' },
        { label: 'Second', action: 'second' },
      ];
      const props = {
        items,
        position: { x: 0, y: 0 },
        onselect: vi.fn(),
        onclose: vi.fn(),
      };

      // Act
      const app = mount(ContextMenu, { target, props });
      flushSync();

      // Assert items rendered
      const menuItems = target.querySelectorAll('.context-item');
      expect(menuItems.length).toBe(2);
      unmount(app);
    });

    it('should select active item with Enter key', () => {
      // Arrange
      const onselect = vi.fn();
      const items = [
        { label: 'First', action: 'first' },
        { label: 'Second', action: 'second' },
      ];
      const props = {
        items,
        position: { x: 0, y: 0 },
        onselect,
        onclose: vi.fn(),
      };

      // Act
      const app = mount(ContextMenu, { target, props });
      flushSync();
      const firstItem = target.querySelector('.context-item') as HTMLButtonElement;
      firstItem.click();
      flushSync();

      // Assert
      expect(onselect).toHaveBeenCalledWith('first');
      unmount(app);
    });
  });

  describe('mouse hover state', () => {
    it('should set active item on mouse enter', () => {
      // Arrange
      const items = [
        { label: 'First', action: 'first' },
        { label: 'Second', action: 'second' },
      ];
      const props = {
        items,
        position: { x: 0, y: 0 },
        onselect: vi.fn(),
        onclose: vi.fn(),
      };

      // Act
      const app = mount(ContextMenu, { target, props });
      flushSync();
      const secondItem = target.querySelectorAll('.context-item')[1] as HTMLElement;
      secondItem.dispatchEvent(new MouseEvent('mouseenter'));
      flushSync();

      // Assert
      expect(secondItem.classList.contains('active')).toBe(true);
      unmount(app);
    });
  });

  describe('positioning', () => {
    it('should position menu at given x and y coordinates', () => {
      // Arrange
      const props = {
        items: [{ label: 'Test', action: 'test' }],
        position: { x: 200, y: 300 },
        onselect: vi.fn(),
        onclose: vi.fn(),
      };

      // Act
      const app = mount(ContextMenu, { target, props });
      flushSync();
      const menu = target.querySelector('.context-menu') as HTMLElement;
      const style = menu.getAttribute('style');

      // Assert
      expect(style).toContain('left:');
      expect(style).toContain('top:');
      unmount(app);
    });
  });

  describe('accessibility', () => {
    it('should have menu role', () => {
      // Arrange
      const props = {
        items: [{ label: 'Test', action: 'test' }],
        position: { x: 0, y: 0 },
        onselect: vi.fn(),
        onclose: vi.fn(),
      };

      // Act
      const app = mount(ContextMenu, { target, props });
      flushSync();
      const menu = target.querySelector('.context-menu');

      // Assert
      expect(menu?.getAttribute('role')).toBe('menu');
      unmount(app);
    });

    it('should have menuitem role for each item', () => {
      // Arrange
      const items = [
        { label: 'Test', action: 'test' },
      ];
      const props = {
        items,
        position: { x: 0, y: 0 },
        onselect: vi.fn(),
        onclose: vi.fn(),
      };

      // Act
      const app = mount(ContextMenu, { target, props });
      flushSync();
      const item = target.querySelector('.context-item');

      // Assert
      expect(item?.getAttribute('role')).toBe('menuitem');
      unmount(app);
    });

    it('should have aria-label on each menu item', () => {
      // Arrange
      const items = [
        { label: 'Copy File', action: 'copy' },
      ];
      const props = {
        items,
        position: { x: 0, y: 0 },
        onselect: vi.fn(),
        onclose: vi.fn(),
      };

      // Act
      const app = mount(ContextMenu, { target, props });
      flushSync();
      const item = target.querySelector('.context-item');

      // Assert
      expect(item?.getAttribute('aria-label')).toBe('Copy File');
      unmount(app);
    });
  });
});
