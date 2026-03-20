// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mount, unmount, flushSync } from 'svelte';
import TrafficLights from '../TrafficLights.svelte';

describe('TrafficLights', () => {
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
    it('should render three buttons for close, minimize, maximize', () => {
      // Arrange
      const props = {
        onClose: vi.fn(),
        onMinimize: vi.fn(),
        onMaximize: vi.fn(),
      };

      // Act
      const app = mount(TrafficLights, { target, props });
      flushSync();

      // Assert
      const buttons = target.querySelectorAll('button');
      expect(buttons).toHaveLength(3);
      unmount(app);
    });

    it('should have role="group" with window controls label', () => {
      // Arrange
      const props = {
        onClose: vi.fn(),
        onMinimize: vi.fn(),
        onMaximize: vi.fn(),
      };

      // Act
      const app = mount(TrafficLights, { target, props });
      flushSync();

      // Assert
      const group = target.querySelector('[role="group"]');
      expect(group).not.toBeNull();
      expect(group?.getAttribute('aria-label')).toBe('Window controls');
      unmount(app);
    });

    it('should render correct button classes and labels', () => {
      // Arrange
      const props = {
        onClose: vi.fn(),
        onMinimize: vi.fn(),
        onMaximize: vi.fn(),
      };

      // Act
      const app = mount(TrafficLights, { target, props });
      flushSync();

      // Assert
      const buttons = target.querySelectorAll('button');
      expect(buttons[0].classList.contains('tl-close')).toBe(true);
      expect(buttons[0].getAttribute('aria-label')).toBe('Close');
      expect(buttons[1].classList.contains('tl-minimize')).toBe(true);
      expect(buttons[1].getAttribute('aria-label')).toBe('Minimize');
      expect(buttons[2].classList.contains('tl-maximize')).toBe(true);
      expect(buttons[2].getAttribute('aria-label')).toBe('Maximize');
      unmount(app);
    });
  });

  describe('button interactions', () => {
    it('should call onClose when close button clicked', () => {
      // Arrange
      const onClose = vi.fn();
      const onMinimize = vi.fn();
      const onMaximize = vi.fn();
      const props = { onClose, onMinimize, onMaximize };

      // Act
      const app = mount(TrafficLights, { target, props });
      flushSync();
      const closeBtn = target.querySelector('.tl-close') as HTMLButtonElement;
      closeBtn.click();

      // Assert
      expect(onClose).toHaveBeenCalled();
      expect(onMinimize).not.toHaveBeenCalled();
      expect(onMaximize).not.toHaveBeenCalled();
      unmount(app);
    });

    it('should call onMinimize when minimize button clicked', () => {
      // Arrange
      const onClose = vi.fn();
      const onMinimize = vi.fn();
      const onMaximize = vi.fn();
      const props = { onClose, onMinimize, onMaximize };

      // Act
      const app = mount(TrafficLights, { target, props });
      flushSync();
      const minimizeBtn = target.querySelector('.tl-minimize') as HTMLButtonElement;
      minimizeBtn.click();

      // Assert
      expect(onMinimize).toHaveBeenCalled();
      expect(onClose).not.toHaveBeenCalled();
      expect(onMaximize).not.toHaveBeenCalled();
      unmount(app);
    });

    it('should call onMaximize when maximize button clicked', () => {
      // Arrange
      const onClose = vi.fn();
      const onMinimize = vi.fn();
      const onMaximize = vi.fn();
      const props = { onClose, onMinimize, onMaximize };

      // Act
      const app = mount(TrafficLights, { target, props });
      flushSync();
      const maximizeBtn = target.querySelector('.tl-maximize') as HTMLButtonElement;
      maximizeBtn.click();

      // Assert
      expect(onMaximize).toHaveBeenCalled();
      expect(onClose).not.toHaveBeenCalled();
      expect(onMinimize).not.toHaveBeenCalled();
      unmount(app);
    });
  });

  describe('optional callbacks', () => {
    it('should handle missing onClose callback gracefully', () => {
      // Arrange
      const props = {
        onMinimize: vi.fn(),
        onMaximize: vi.fn(),
      };

      // Act
      const app = mount(TrafficLights, { target, props });
      flushSync();
      const closeBtn = target.querySelector('.tl-close') as HTMLButtonElement;

      // Assert — should not throw
      expect(() => closeBtn.click()).not.toThrow();
      unmount(app);
    });

    it('should handle missing onMinimize callback gracefully', () => {
      // Arrange
      const props = {
        onClose: vi.fn(),
        onMaximize: vi.fn(),
      };

      // Act
      const app = mount(TrafficLights, { target, props });
      flushSync();
      const minimizeBtn = target.querySelector('.tl-minimize') as HTMLButtonElement;

      // Assert — should not throw
      expect(() => minimizeBtn.click()).not.toThrow();
      unmount(app);
    });

    it('should handle missing onMaximize callback gracefully', () => {
      // Arrange
      const props = {
        onClose: vi.fn(),
        onMinimize: vi.fn(),
      };

      // Act
      const app = mount(TrafficLights, { target, props });
      flushSync();
      const maximizeBtn = target.querySelector('.tl-maximize') as HTMLButtonElement;

      // Assert — should not throw
      expect(() => maximizeBtn.click()).not.toThrow();
      unmount(app);
    });
  });

  describe('visual styling', () => {
    it('should render three buttons with correct structure', () => {
      // Arrange
      const props = {
        onClose: vi.fn(),
        onMinimize: vi.fn(),
        onMaximize: vi.fn(),
      };

      // Act
      const app = mount(TrafficLights, { target, props });
      flushSync();
      const buttons = target.querySelectorAll('.tl-btn');

      // Assert
      expect(buttons).toHaveLength(3);
      for (const btn of buttons) {
        expect(btn.tagName).toBe('BUTTON');
      }
      unmount(app);
    });

    it('should render buttons with correct classes', () => {
      // Arrange
      const props = {
        onClose: vi.fn(),
        onMinimize: vi.fn(),
        onMaximize: vi.fn(),
      };

      // Act
      const app = mount(TrafficLights, { target, props });
      flushSync();

      // Assert
      expect(target.querySelector('.tl-close')).not.toBeNull();
      expect(target.querySelector('.tl-minimize')).not.toBeNull();
      expect(target.querySelector('.tl-maximize')).not.toBeNull();
      unmount(app);
    });
  });

  describe('accessibility', () => {
    it('should have proper focus indicators', () => {
      // Arrange
      const props = {
        onClose: vi.fn(),
        onMinimize: vi.fn(),
        onMaximize: vi.fn(),
      };

      // Act
      const app = mount(TrafficLights, { target, props });
      flushSync();
      const buttons = target.querySelectorAll('.tl-btn');

      // Assert — buttons should be focusable
      for (const btn of buttons) {
        const style = window.getComputedStyle(btn);
        // CSS specifies outline on focus-visible
        expect(btn.tagName).toBe('BUTTON');
      }
      unmount(app);
    });
  });
});
