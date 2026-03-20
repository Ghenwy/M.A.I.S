/**
 * domain/__tests__/KeyboardHandler.test.ts
 * Unit tests for KeyboardHandler — keyboard shortcuts
 * BDD/AAA pattern with Vitest
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createKeyboardHandler, type KeyboardActions } from '../KeyboardHandler';

describe('KeyboardHandler', () => {
  let mockActions: KeyboardActions;
  let keyboardHandler: ReturnType<typeof createKeyboardHandler>;

  beforeEach(() => {
    // Arrange
    mockActions = {
      zoomIn: vi.fn(),
      zoomOut: vi.fn(),
      resetZoom: vi.fn(),
      navigatePrev: vi.fn(),
      navigateNext: vi.fn(),
      toggleInfo: vi.fn(),
      toggleFullscreen: vi.fn(),
      toggleSlideshow: vi.fn(),
      actualSize: vi.fn()
    };

    keyboardHandler = createKeyboardHandler(mockActions);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('zoom controls', () => {
    it('should call zoomIn when pressing + key', () => {
      // Arrange
      const event = new KeyboardEvent('keydown', { key: '+' });
      const preventDefaultSpy = vi.spyOn(event, 'preventDefault');

      // Act
      keyboardHandler(event);

      // Assert
      expect(mockActions.zoomIn).toHaveBeenCalledOnce();
      expect(preventDefaultSpy).toHaveBeenCalledOnce();
    });

    it('should call zoomIn when pressing = key (shift+plus)', () => {
      // Arrange
      const event = new KeyboardEvent('keydown', { key: '=' });

      // Act
      keyboardHandler(event);

      // Assert
      expect(mockActions.zoomIn).toHaveBeenCalledOnce();
    });

    it('should call zoomOut when pressing - key', () => {
      // Arrange
      const event = new KeyboardEvent('keydown', { key: '-' });

      // Act
      keyboardHandler(event);

      // Assert
      expect(mockActions.zoomOut).toHaveBeenCalledOnce();
    });

    it('should call resetZoom when pressing 0 key', () => {
      // Arrange
      const event = new KeyboardEvent('keydown', { key: '0' });

      // Act
      keyboardHandler(event);

      // Assert
      expect(mockActions.resetZoom).toHaveBeenCalledOnce();
    });

    it('should call resetZoom when pressing r key (lowercase)', () => {
      // Arrange
      const event = new KeyboardEvent('keydown', { key: 'r' });

      // Act
      keyboardHandler(event);

      // Assert
      expect(mockActions.resetZoom).toHaveBeenCalledOnce();
    });

    it('should call resetZoom when pressing R key (uppercase)', () => {
      // Arrange
      const event = new KeyboardEvent('keydown', { key: 'R' });

      // Act
      keyboardHandler(event);

      // Assert
      expect(mockActions.resetZoom).toHaveBeenCalledOnce();
    });

    it('should call actualSize when pressing 1 key', () => {
      // Arrange
      const event = new KeyboardEvent('keydown', { key: '1' });

      // Act
      keyboardHandler(event);

      // Assert
      expect(mockActions.actualSize).toHaveBeenCalledOnce();
    });
  });

  describe('navigation controls', () => {
    it('should call navigatePrev when pressing ArrowLeft', () => {
      // Arrange
      const event = new KeyboardEvent('keydown', { key: 'ArrowLeft' });

      // Act
      keyboardHandler(event);

      // Assert
      expect(mockActions.navigatePrev).toHaveBeenCalledOnce();
    });

    it('should call navigateNext when pressing ArrowRight', () => {
      // Arrange
      const event = new KeyboardEvent('keydown', { key: 'ArrowRight' });

      // Act
      keyboardHandler(event);

      // Assert
      expect(mockActions.navigateNext).toHaveBeenCalledOnce();
    });
  });

  describe('toggle controls', () => {
    it('should call toggleInfo when pressing i key (lowercase)', () => {
      // Arrange
      const event = new KeyboardEvent('keydown', { key: 'i' });

      // Act
      keyboardHandler(event);

      // Assert
      expect(mockActions.toggleInfo).toHaveBeenCalledOnce();
    });

    it('should call toggleInfo when pressing I key (uppercase)', () => {
      // Arrange
      const event = new KeyboardEvent('keydown', { key: 'I' });

      // Act
      keyboardHandler(event);

      // Assert
      expect(mockActions.toggleInfo).toHaveBeenCalledOnce();
    });

    it('should call toggleFullscreen when pressing f key (lowercase)', () => {
      // Arrange
      const event = new KeyboardEvent('keydown', { key: 'f' });

      // Act
      keyboardHandler(event);

      // Assert
      expect(mockActions.toggleFullscreen).toHaveBeenCalledOnce();
    });

    it('should call toggleFullscreen when pressing F key (uppercase)', () => {
      // Arrange
      const event = new KeyboardEvent('keydown', { key: 'F' });

      // Act
      keyboardHandler(event);

      // Assert
      expect(mockActions.toggleFullscreen).toHaveBeenCalledOnce();
    });

    it('should call toggleSlideshow when pressing s key (lowercase)', () => {
      // Arrange
      const event = new KeyboardEvent('keydown', { key: 's' });

      // Act
      keyboardHandler(event);

      // Assert
      expect(mockActions.toggleSlideshow).toHaveBeenCalledOnce();
    });

    it('should call toggleSlideshow when pressing S key (uppercase)', () => {
      // Arrange
      const event = new KeyboardEvent('keydown', { key: 'S' });

      // Act
      keyboardHandler(event);

      // Assert
      expect(mockActions.toggleSlideshow).toHaveBeenCalledOnce();
    });
  });

  describe('event prevention', () => {
    it('should preventDefault for all handled keys', () => {
      // Arrange
      const testKeys = ['+', '=', '-', '0', 'r', 'R', 'ArrowLeft', 'ArrowRight', 'i', 'I', 'f', 'F', 's', 'S', '1'];

      // Act & Assert
      for (const key of testKeys) {
        const event = new KeyboardEvent('keydown', { key });
        const preventDefaultSpy = vi.spyOn(event, 'preventDefault');
        keyboardHandler(event);
        expect(preventDefaultSpy).toHaveBeenCalled();
      }
    });

    it('should not prevent default for unknown keys', () => {
      // Arrange
      const event = new KeyboardEvent('keydown', { key: 'x' });
      const preventDefaultSpy = vi.spyOn(event, 'preventDefault');

      // Act
      keyboardHandler(event);

      // Assert
      expect(preventDefaultSpy).not.toHaveBeenCalled();
    });
  });

  describe('isolation and call count', () => {
    it('should only call the relevant action for each key', () => {
      // Arrange
      const event = new KeyboardEvent('keydown', { key: '+' });

      // Act
      keyboardHandler(event);

      // Assert
      expect(mockActions.zoomIn).toHaveBeenCalledOnce();
      expect(mockActions.zoomOut).not.toHaveBeenCalled();
      expect(mockActions.resetZoom).not.toHaveBeenCalled();
      expect(mockActions.navigatePrev).not.toHaveBeenCalled();
      expect(mockActions.navigateNext).not.toHaveBeenCalled();
      expect(mockActions.toggleInfo).not.toHaveBeenCalled();
      expect(mockActions.toggleFullscreen).not.toHaveBeenCalled();
      expect(mockActions.toggleSlideshow).not.toHaveBeenCalled();
      expect(mockActions.actualSize).not.toHaveBeenCalled();
    });

    it('should handle multiple keypresses sequentially', () => {
      // Arrange & Act
      keyboardHandler(new KeyboardEvent('keydown', { key: '+' }));
      keyboardHandler(new KeyboardEvent('keydown', { key: '+' }));
      keyboardHandler(new KeyboardEvent('keydown', { key: '-' }));

      // Assert
      expect(mockActions.zoomIn).toHaveBeenCalledTimes(2);
      expect(mockActions.zoomOut).toHaveBeenCalledOnce();
    });
  });

  describe('edge cases', () => {
    it('should not throw when no action is matched', () => {
      // Arrange
      const event = new KeyboardEvent('keydown', { key: 'Escape' });

      // Act & Assert
      expect(() => keyboardHandler(event)).not.toThrow();
    });

    it('should not call any action for empty key', () => {
      // Arrange
      const event = new KeyboardEvent('keydown', { key: '' });

      // Act
      keyboardHandler(event);

      // Assert
      Object.values(mockActions).forEach(fn => {
        expect(fn).not.toHaveBeenCalled();
      });
    });

    it('should handle null-like actions gracefully', () => {
      // Arrange
      const incompleteActions = {
        zoomIn: vi.fn(),
        zoomOut: vi.fn(),
        resetZoom: vi.fn(),
        navigatePrev: vi.fn(),
        navigateNext: vi.fn(),
        toggleInfo: vi.fn(),
        toggleFullscreen: vi.fn(),
        toggleSlideshow: vi.fn(),
        actualSize: vi.fn()
      };
      const handler = createKeyboardHandler(incompleteActions);

      // Act & Assert
      expect(() => handler(new KeyboardEvent('keydown', { key: '+' }))).not.toThrow();
    });
  });

  describe('complex sequences', () => {
    it('should handle zoom sequence correctly', () => {
      // Arrange & Act
      keyboardHandler(new KeyboardEvent('keydown', { key: '+' }));
      keyboardHandler(new KeyboardEvent('keydown', { key: '+' }));
      keyboardHandler(new KeyboardEvent('keydown', { key: '-' }));
      keyboardHandler(new KeyboardEvent('keydown', { key: '0' }));

      // Assert
      expect(mockActions.zoomIn).toHaveBeenCalledTimes(2);
      expect(mockActions.zoomOut).toHaveBeenCalledOnce();
      expect(mockActions.resetZoom).toHaveBeenCalledOnce();
    });

    it('should handle mixed navigation and zoom', () => {
      // Arrange & Act
      keyboardHandler(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
      keyboardHandler(new KeyboardEvent('keydown', { key: '+' }));
      keyboardHandler(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
      keyboardHandler(new KeyboardEvent('keydown', { key: '-' }));

      // Assert
      expect(mockActions.navigatePrev).toHaveBeenCalledOnce();
      expect(mockActions.zoomIn).toHaveBeenCalledOnce();
      expect(mockActions.navigateNext).toHaveBeenCalledOnce();
      expect(mockActions.zoomOut).toHaveBeenCalledOnce();
    });
  });
});
