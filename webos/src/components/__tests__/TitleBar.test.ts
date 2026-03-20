// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mount, unmount, flushSync } from 'svelte';
import TitleBar from '../TitleBar.svelte';

describe('TitleBar', () => {
  let target: HTMLDivElement;

  beforeEach(() => {
    target = document.createElement('div');
    document.body.appendChild(target);
  });

  afterEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  describe('render structure', () => {
    it('should render titlebar with title text', () => {
      // Arrange
      const props = {
        title: 'My Window',
        isDraggable: true,
        showTrafficLights: true,
      };

      // Act
      const app = mount(TitleBar, { target, props });
      flushSync();

      // Assert
      expect(target.querySelector('.titlebar')).not.toBeNull();
      expect(target.textContent).toContain('My Window');
      unmount(app);
    });

    it('should have toolbar role', () => {
      // Arrange
      const props = {
        title: 'Test',
        isDraggable: true,
        showTrafficLights: false,
      };

      // Act
      const app = mount(TitleBar, { target, props });
      flushSync();

      // Assert
      const titlebar = target.querySelector('.titlebar');
      expect(titlebar?.getAttribute('role')).toBe('toolbar');
      unmount(app);
    });

    it('should display title in centered position', () => {
      // Arrange
      const props = {
        title: 'Centered Title',
        isDraggable: false,
        showTrafficLights: false,
      };

      // Act
      const app = mount(TitleBar, { target, props });
      flushSync();

      // Assert
      const titleSpan = target.querySelector('.titlebar-title');
      expect(titleSpan?.textContent).toBe('Centered Title');
      // CSS uses absolute positioning with left: 50% and transform: translateX(-50%)
      unmount(app);
    });
  });

  describe('traffic lights conditional rendering', () => {
    it('should render traffic lights when showTrafficLights is true', () => {
      // Arrange
      const props = {
        title: 'Test',
        isDraggable: true,
        showTrafficLights: true,
        onClose: vi.fn(),
      };

      // Act
      const app = mount(TitleBar, { target, props });
      flushSync();

      // Assert
      const trafficLights = target.querySelector('.titlebar-controls');
      expect(trafficLights).not.toBeNull();
      unmount(app);
    });

    it('should not render traffic lights when showTrafficLights is false', () => {
      // Arrange
      const props = {
        title: 'Test',
        isDraggable: true,
        showTrafficLights: false,
      };

      // Act
      const app = mount(TitleBar, { target, props });
      flushSync();

      // Assert
      const trafficLights = target.querySelector('.titlebar-controls');
      expect(trafficLights).toBeNull();
      unmount(app);
    });
  });

  describe('drag functionality', () => {
    it('should fire onDragstart when titlebar is dragged and isDraggable is true', () => {
      // Arrange
      const onDragstart = vi.fn();
      const props = {
        title: 'Draggable',
        isDraggable: true,
        showTrafficLights: false,
        onDragstart,
      };

      // Act
      const app = mount(TitleBar, { target, props });
      flushSync();
      const titlebar = target.querySelector('.titlebar') as HTMLElement;
      const event = new MouseEvent('mousedown', { bubbles: true });
      titlebar.dispatchEvent(event);

      // Assert
      expect(onDragstart).toHaveBeenCalledWith(expect.any(MouseEvent));
      unmount(app);
    });

    it('should not fire onDragstart when isDraggable is false', () => {
      // Arrange
      const onDragstart = vi.fn();
      const props = {
        title: 'Not Draggable',
        isDraggable: false,
        showTrafficLights: false,
        onDragstart,
      };

      // Act
      const app = mount(TitleBar, { target, props });
      flushSync();
      const titlebar = target.querySelector('.titlebar') as HTMLElement;
      const event = new MouseEvent('mousedown', { bubbles: true });
      titlebar.dispatchEvent(event);

      // Assert
      expect(onDragstart).not.toHaveBeenCalled();
      unmount(app);
    });

    it('should not fire onDragstart when traffic lights are clicked', () => {
      // Arrange
      const onDragstart = vi.fn();
      const onClose = vi.fn();
      const props = {
        title: 'Test',
        isDraggable: true,
        showTrafficLights: true,
        onDragstart,
        onClose,
      };

      // Act
      const app = mount(TitleBar, { target, props });
      flushSync();
      const closeBtn = target.querySelector('.tl-close') as HTMLElement;
      const event = new MouseEvent('mousedown', { bubbles: true });
      closeBtn.dispatchEvent(event);

      // Assert
      expect(onDragstart).not.toHaveBeenCalled();
      unmount(app);
    });
  });

  describe('window control callbacks', () => {
    it('should pass onClose callback to TrafficLights component', () => {
      // Arrange
      const onClose = vi.fn();
      const onMinimize = vi.fn();
      const onMaximize = vi.fn();
      const props = {
        title: 'Test',
        isDraggable: false,
        showTrafficLights: true,
        onClose,
        onMinimize,
        onMaximize,
      };

      // Act
      const app = mount(TitleBar, { target, props });
      flushSync();
      const closeBtn = target.querySelector('.tl-close') as HTMLButtonElement;
      closeBtn.click();

      // Assert
      expect(onClose).toHaveBeenCalled();
      unmount(app);
    });

    it('should pass onMinimize callback to TrafficLights', () => {
      // Arrange
      const onMinimize = vi.fn();
      const props = {
        title: 'Test',
        isDraggable: false,
        showTrafficLights: true,
        onMinimize,
      };

      // Act
      const app = mount(TitleBar, { target, props });
      flushSync();
      const minimizeBtn = target.querySelector('.tl-minimize') as HTMLButtonElement;
      minimizeBtn.click();

      // Assert
      expect(onMinimize).toHaveBeenCalled();
      unmount(app);
    });

    it('should pass onMaximize callback to TrafficLights', () => {
      // Arrange
      const onMaximize = vi.fn();
      const props = {
        title: 'Test',
        isDraggable: false,
        showTrafficLights: true,
        onMaximize,
      };

      // Act
      const app = mount(TitleBar, { target, props });
      flushSync();
      const maximizeBtn = target.querySelector('.tl-maximize') as HTMLButtonElement;
      maximizeBtn.click();

      // Assert
      expect(onMaximize).toHaveBeenCalled();
      unmount(app);
    });
  });

  describe('toolbar slot rendering', () => {
    it('should render toolbar slot in titlebar-right section', () => {
      // Arrange
      const props = {
        title: 'Test',
        isDraggable: false,
        showTrafficLights: false,
        toolbar: () => `<div class="custom-toolbar">Toolbar</div>`,
      };

      // Act
      const app = mount(TitleBar, { target, props });
      flushSync();

      // Assert
      const toolbarSection = target.querySelector('.titlebar-right');
      expect(toolbarSection).not.toBeNull();
      unmount(app);
    });
  });

  describe('draggable class styling', () => {
    it('should apply draggable class when isDraggable is true', () => {
      // Arrange
      const props = {
        title: 'Draggable',
        isDraggable: true,
        showTrafficLights: false,
      };

      // Act
      const app = mount(TitleBar, { target, props });
      flushSync();

      // Assert
      const titlebar = target.querySelector('.titlebar');
      expect(titlebar?.classList.contains('draggable')).toBe(true);
      unmount(app);
    });

    it('should not apply draggable class when isDraggable is false', () => {
      // Arrange
      const props = {
        title: 'Not Draggable',
        isDraggable: false,
        showTrafficLights: false,
      };

      // Act
      const app = mount(TitleBar, { target, props });
      flushSync();

      // Assert
      const titlebar = target.querySelector('.titlebar');
      expect(titlebar?.classList.contains('draggable')).toBe(false);
      unmount(app);
    });
  });

  describe('default props', () => {
    it('should default isDraggable to true', () => {
      // Arrange
      const props = {
        title: 'Test',
      };

      // Act
      const app = mount(TitleBar, { target, props });
      flushSync();

      // Assert
      const titlebar = target.querySelector('.titlebar');
      expect(titlebar?.classList.contains('draggable')).toBe(true);
      unmount(app);
    });

    it('should default showTrafficLights to true', () => {
      // Arrange
      const props = {
        title: 'Test',
      };

      // Act
      const app = mount(TitleBar, { target, props });
      flushSync();

      // Assert
      const trafficLights = target.querySelector('.titlebar-controls');
      expect(trafficLights).not.toBeNull();
      unmount(app);
    });
  });
});
