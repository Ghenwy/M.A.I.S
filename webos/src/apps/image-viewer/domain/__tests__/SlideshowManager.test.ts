/**
 * domain/__tests__/SlideshowManager.test.ts
 * Unit tests for SlideshowManager — slideshow state machine
 * BDD/AAA pattern with Vitest + fake timers
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { SlideshowManager } from '../SlideshowManager';

describe('SlideshowManager', () => {
  let slideshowManager: SlideshowManager;
  let onNextMock: () => void;

  beforeEach(() => {
    // Arrange
    vi.useFakeTimers();
    onNextMock = vi.fn() as unknown as () => void;
    slideshowManager = new SlideshowManager(2000); // 2 second interval
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  describe('initialization', () => {
    it('should initialize with stopped state', () => {
      // Arrange & Act & Assert
      expect(slideshowManager.isRunning()).toBe(false);
    });

    it('should accept interval duration in constructor', () => {
      // Arrange
      const manager = new SlideshowManager(5000);

      // Act & Assert
      expect(manager.isRunning()).toBe(false);
    });
  });

  describe('start method', () => {
    it('should start the slideshow and call onNext at interval', () => {
      // Arrange & Act
      slideshowManager.start(onNextMock);

      // Assert initial state
      expect(slideshowManager.isRunning()).toBe(true);
      expect(onNextMock).not.toHaveBeenCalled();

      // Advance timer by 2 seconds
      vi.advanceTimersByTime(2000);

      // Assert
      expect(onNextMock).toHaveBeenCalledOnce();
    });

    it('should call onNext repeatedly at interval', () => {
      // Arrange & Act
      slideshowManager.start(onNextMock);

      // Assert
      expect(slideshowManager.isRunning()).toBe(true);

      // Advance to first interval
      vi.advanceTimersByTime(2000);
      expect(onNextMock).toHaveBeenCalledTimes(1);

      // Advance to second interval
      vi.advanceTimersByTime(2000);
      expect(onNextMock).toHaveBeenCalledTimes(2);

      // Advance to third interval
      vi.advanceTimersByTime(2000);
      expect(onNextMock).toHaveBeenCalledTimes(3);
    });

    it('should not restart if already running', () => {
      // Arrange
      const setIntervalSpy = vi.spyOn(global, 'setInterval');
      slideshowManager.start(onNextMock);

      // Act
      slideshowManager.start(onNextMock);

      // Assert
      expect(slideshowManager.isRunning()).toBe(true);
      expect(setIntervalSpy).toHaveBeenCalledOnce();
    });

    it('should use the provided callback', () => {
      // Arrange
      const callback1 = vi.fn();
      const callback2 = vi.fn();

      // Act
      slideshowManager.start(callback1);
      vi.advanceTimersByTime(2000);

      // Stop and start with different callback
      slideshowManager.stop();
      slideshowManager.start(callback2);
      vi.advanceTimersByTime(2000);

      // Assert
      expect(callback1).toHaveBeenCalledOnce();
      expect(callback2).toHaveBeenCalledOnce();
    });
  });

  describe('stop method', () => {
    it('should stop the slideshow', () => {
      // Arrange
      slideshowManager.start(onNextMock);

      // Act
      slideshowManager.stop();

      // Assert
      expect(slideshowManager.isRunning()).toBe(false);
    });

    it('should clear the interval', () => {
      // Arrange
      slideshowManager.start(onNextMock);
      vi.advanceTimersByTime(2000);
      expect(onNextMock).toHaveBeenCalledOnce();

      // Act
      slideshowManager.stop();
      vi.advanceTimersByTime(2000);

      // Assert
      expect(onNextMock).toHaveBeenCalledOnce(); // Not called again
    });

    it('should not throw when stopping if not running', () => {
      // Arrange & Act & Assert
      expect(() => slideshowManager.stop()).not.toThrow();
    });

    it('should handle multiple stop calls', () => {
      // Arrange
      slideshowManager.start(onNextMock);

      // Act & Assert
      expect(() => {
        slideshowManager.stop();
        slideshowManager.stop();
        slideshowManager.stop();
      }).not.toThrow();

      expect(slideshowManager.isRunning()).toBe(false);
    });
  });

  describe('toggle method', () => {
    it('should start slideshow when not running', () => {
      // Arrange & Act
      slideshowManager.toggle(onNextMock);

      // Assert
      expect(slideshowManager.isRunning()).toBe(true);
      vi.advanceTimersByTime(2000);
      expect(onNextMock).toHaveBeenCalledOnce();
    });

    it('should stop slideshow when running', () => {
      // Arrange
      slideshowManager.start(onNextMock);
      expect(slideshowManager.isRunning()).toBe(true);

      // Act
      slideshowManager.toggle(onNextMock);

      // Assert
      expect(slideshowManager.isRunning()).toBe(false);
      vi.advanceTimersByTime(2000);
      expect(onNextMock).toHaveBeenCalledTimes(0); // No additional calls
    });

    it('should toggle state multiple times', () => {
      // Arrange & Act
      slideshowManager.toggle(onNextMock);
      expect(slideshowManager.isRunning()).toBe(true);

      slideshowManager.toggle(onNextMock);
      expect(slideshowManager.isRunning()).toBe(false);

      slideshowManager.toggle(onNextMock);
      expect(slideshowManager.isRunning()).toBe(true);

      // Assert
      vi.advanceTimersByTime(2000);
      expect(onNextMock).toHaveBeenCalledOnce();
    });

    it('should use provided callback when toggling from off to on', () => {
      // Arrange
      const callback = vi.fn();

      // Act
      slideshowManager.toggle(callback);

      // Assert
      expect(slideshowManager.isRunning()).toBe(true);
      vi.advanceTimersByTime(2000);
      expect(callback).toHaveBeenCalledOnce();
    });
  });

  describe('isRunning method', () => {
    it('should return correct state after operations', () => {
      // Arrange & Act & Assert
      expect(slideshowManager.isRunning()).toBe(false);

      slideshowManager.start(onNextMock);
      expect(slideshowManager.isRunning()).toBe(true);

      slideshowManager.stop();
      expect(slideshowManager.isRunning()).toBe(false);

      slideshowManager.toggle(onNextMock);
      expect(slideshowManager.isRunning()).toBe(true);
    });
  });

  describe('destroy method', () => {
    it('should stop the slideshow', () => {
      // Arrange
      slideshowManager.start(onNextMock);

      // Act
      slideshowManager.destroy();

      // Assert
      expect(slideshowManager.isRunning()).toBe(false);
    });

    it('should clear interval and prevent further callbacks', () => {
      // Arrange
      slideshowManager.start(onNextMock);
      vi.advanceTimersByTime(2000);
      expect(onNextMock).toHaveBeenCalledOnce();

      // Act
      slideshowManager.destroy();
      vi.advanceTimersByTime(2000);

      // Assert
      expect(onNextMock).toHaveBeenCalledOnce();
    });

    it('should not throw when destroying if not running', () => {
      // Arrange & Act & Assert
      expect(() => slideshowManager.destroy()).not.toThrow();
    });
  });

  describe('timing precision', () => {
    it('should respect exact interval duration', () => {
      // Arrange
      const manager = new SlideshowManager(3500);
      const callback = vi.fn();

      // Act
      manager.start(callback);

      // Assert
      vi.advanceTimersByTime(3499);
      expect(callback).not.toHaveBeenCalled();

      vi.advanceTimersByTime(1);
      expect(callback).toHaveBeenCalledOnce();
    });

    it('should handle rapid start/stop cycles', () => {
      // Arrange & Act & Assert
      expect(() => {
        slideshowManager.start(onNextMock);
        slideshowManager.stop();
        slideshowManager.start(onNextMock);
        slideshowManager.stop();
      }).not.toThrow();

      expect(slideshowManager.isRunning()).toBe(false);
    });

    it('should handle very small intervals', () => {
      // Arrange
      const manager = new SlideshowManager(10);
      const callback = vi.fn();

      // Act
      manager.start(callback);
      vi.advanceTimersByTime(100);

      // Assert
      expect(callback).toHaveBeenCalledTimes(10);
    });

    it('should handle very large intervals', () => {
      // Arrange
      const manager = new SlideshowManager(30000); // 30 seconds
      const callback = vi.fn();

      // Act
      manager.start(callback);
      vi.advanceTimersByTime(30000);

      // Assert
      expect(callback).toHaveBeenCalledOnce();
    });
  });

  describe('state transitions', () => {
    it('should handle complete workflow: start → interval fire → toggle → destroy', () => {
      // Arrange & Act
      slideshowManager.start(onNextMock);
      expect(slideshowManager.isRunning()).toBe(true);

      vi.advanceTimersByTime(2000);
      expect(onNextMock).toHaveBeenCalledOnce();

      slideshowManager.toggle(onNextMock);
      expect(slideshowManager.isRunning()).toBe(false);

      vi.advanceTimersByTime(2000);
      expect(onNextMock).toHaveBeenCalledOnce(); // No additional call

      slideshowManager.destroy();
      expect(slideshowManager.isRunning()).toBe(false);

      // Assert
      expect(onNextMock).toHaveBeenCalledOnce();
    });

    it('should handle restart with different interval', () => {
      // Arrange
      const manager = new SlideshowManager(2000);
      const callback = vi.fn();

      // Act & Assert
      manager.start(callback);
      vi.advanceTimersByTime(2000);
      expect(callback).toHaveBeenCalledTimes(1);

      manager.stop();

      // Create new manager with different interval
      const manager2 = new SlideshowManager(1000);
      manager2.start(callback);
      vi.advanceTimersByTime(1000);
      expect(callback).toHaveBeenCalledTimes(2);

      vi.advanceTimersByTime(1000);
      expect(callback).toHaveBeenCalledTimes(3);
    });
  });

  describe('callback execution', () => {
    it('should execute callback with correct context', () => {
      // Arrange
      const contextCallback = vi.fn();

      // Act
      slideshowManager.start(contextCallback);
      vi.advanceTimersByTime(2000);

      // Assert
      expect(contextCallback).toHaveBeenCalled();
      expect(contextCallback.mock.calls[0][0]).toBeUndefined(); // No arguments passed
    });

    it('should handle callback errors gracefully', () => {
      // Arrange
      const errorCallback = vi.fn(() => {
        throw new Error('Callback error');
      });

      // Act & Assert
      slideshowManager.start(errorCallback);
      expect(() => {
        vi.advanceTimersByTime(2000);
      }).toThrow(); // Error propagates from callback

      slideshowManager.destroy();
    });
  });
});
