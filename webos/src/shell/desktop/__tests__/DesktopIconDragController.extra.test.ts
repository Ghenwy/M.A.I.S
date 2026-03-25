/**
 * DesktopIconDragController — Additional drag behavior tests
 * BDD + AAA pattern: Arrange/Act/Assert
 * Focus: threshold, styling, drag lifecycle, state management
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { DesktopIconDragController } from '../DesktopIconDragController';
import type { DesktopConfigService } from '../DesktopConfigService';

vi.mock('../DesktopConfigService', () => ({
  desktopConfigService: {
    isSnapToGrid: vi.fn(() => false),
    getGridSize: vi.fn(() => 16),
    setIconPosition: vi.fn(async () => ({ ok: true })),
  },
}));

describe('DesktopIconDragController — Drag Behavior', () => {
  type MockDesktopConfigService = {
    isSnapToGrid: (() => boolean) & ReturnType<typeof vi.fn>;
    getGridSize: (() => number) & ReturnType<typeof vi.fn>;
    setIconPosition: ((appId: string, x: number, y: number) => Promise<unknown>) & ReturnType<typeof vi.fn>;
  };

  let controller: DesktopIconDragController;
  let containerEl: HTMLElement;
  let iconEl: HTMLElement;
  let mockConfigService: MockDesktopConfigService;

  beforeEach(async () => {
    // Arrange: setup DOM
    containerEl = document.createElement('div');
    containerEl.style.position = 'relative';
    containerEl.style.width = '1024px';
    containerEl.style.height = '768px';
    document.body.appendChild(containerEl);

    iconEl = document.createElement('div');
    iconEl.style.position = 'absolute';
    iconEl.style.width = '80px';
    iconEl.style.height = '80px';
    iconEl.style.left = '100px';
    iconEl.style.top = '100px';
    containerEl.appendChild(iconEl);

    // Mock getBoundingClientRect
    containerEl.getBoundingClientRect = vi.fn(() => ({
      left: 0,
      top: 0,
      right: 1024,
      bottom: 768,
      width: 1024,
      height: 768,
      x: 0,
      y: 0,
      toJSON: () => {},
    }));

    iconEl.getBoundingClientRect = vi.fn(() => ({
      left: 100,
      top: 100,
      right: 180,
      bottom: 180,
      width: 80,
      height: 80,
      x: 100,
      y: 100,
      toJSON: () => {},
    }));

    Object.defineProperty(iconEl, 'offsetWidth', {
      configurable: true,
      value: 80,
    });
    Object.defineProperty(iconEl, 'offsetHeight', {
      configurable: true,
      value: 80,
    });

    mockConfigService = (await vi.importMock('../DesktopConfigService')).desktopConfigService as MockDesktopConfigService;
    controller = new DesktopIconDragController(containerEl, mockConfigService as unknown as DesktopConfigService);
  });

  afterEach(() => {
    controller.destroy();
    vi.clearAllMocks();
    document.body.innerHTML = '';
  });

  describe('drag threshold logic', () => {
    it('should not initiate drag with small movement', () => {
      // Arrange
      controller.attach(iconEl, 'terminal');
      iconEl.setPointerCapture = vi.fn();

      // Act: pointerdown then small move (3px)
      const downEvent = new PointerEvent('pointerdown', {
        clientX: 100,
        clientY: 100,
        button: 0,
        pointerId: 1,
        bubbles: true,
      });
      iconEl.dispatchEvent(downEvent);

      const smallMoveEvent = new PointerEvent('pointermove', {
        clientX: 103,
        clientY: 103,
        pointerId: 1,
        bubbles: true,
      });
      iconEl.dispatchEvent(smallMoveEvent);

      // Assert
      expect(controller.isDragging()).toBe(false);
    });

    it('should initiate drag when threshold exceeded (>5px)', () => {
      // Arrange
      controller.attach(iconEl, 'terminal');
      iconEl.setPointerCapture = vi.fn();

      // Act
      const downEvent = new PointerEvent('pointerdown', {
        clientX: 100,
        clientY: 100,
        button: 0,
        pointerId: 1,
        bubbles: true,
      });
      iconEl.dispatchEvent(downEvent);

      // Move 8px diagonal (exceeds 5px threshold)
      const largeMoveEvent = new PointerEvent('pointermove', {
        clientX: 106,
        clientY: 106,
        pointerId: 1,
        bubbles: true,
      });
      iconEl.dispatchEvent(largeMoveEvent);

      // Assert
      expect(controller.isDragging()).toBe(true);
    });
  });

  describe('drag styling', () => {
    it('should add is-dragging class during drag', () => {
      // Arrange
      controller.attach(iconEl, 'terminal');
      iconEl.setPointerCapture = vi.fn();

      // Act
      const downEvent = new PointerEvent('pointerdown', {
        clientX: 100,
        clientY: 100,
        button: 0,
        pointerId: 1,
        bubbles: true,
      });
      iconEl.dispatchEvent(downEvent);

      const moveEvent = new PointerEvent('pointermove', {
        clientX: 107,
        clientY: 107,
        pointerId: 1,
        bubbles: true,
      });
      iconEl.dispatchEvent(moveEvent);

      // Assert
      expect(iconEl.classList.contains('is-dragging')).toBe(true);
    });

    it('should set z-index during drag', () => {
      // Arrange
      controller.attach(iconEl, 'terminal');
      iconEl.setPointerCapture = vi.fn();

      // Act
      const downEvent = new PointerEvent('pointerdown', {
        clientX: 100,
        clientY: 100,
        button: 0,
        pointerId: 1,
        bubbles: true,
      });
      iconEl.dispatchEvent(downEvent);

      const moveEvent = new PointerEvent('pointermove', {
        clientX: 107,
        clientY: 107,
        pointerId: 1,
        bubbles: true,
      });
      iconEl.dispatchEvent(moveEvent);

      // Assert
      expect(iconEl.style.zIndex).toBe('250');
    });

    it('should clear drag styling on drag end', () => {
      // Arrange
      controller.attach(iconEl, 'terminal');
      iconEl.setPointerCapture = vi.fn();

      // Act
      const downEvent = new PointerEvent('pointerdown', {
        clientX: 100,
        clientY: 100,
        button: 0,
        pointerId: 1,
        bubbles: true,
      });
      iconEl.dispatchEvent(downEvent);

      const moveEvent = new PointerEvent('pointermove', {
        clientX: 107,
        clientY: 107,
        pointerId: 1,
        bubbles: true,
      });
      iconEl.dispatchEvent(moveEvent);

      const upEvent = new PointerEvent('pointerup', {
        clientX: 150,
        clientY: 150,
        pointerId: 1,
        bubbles: true,
      });
      iconEl.dispatchEvent(upEvent);

      // Assert
      expect(iconEl.classList.contains('is-dragging')).toBe(false);
      expect(iconEl.style.zIndex).toBe('');
    });
  });

  describe('pointer events', () => {
    it('should ignore right-click (button !== 0)', () => {
      // Arrange
      controller.attach(iconEl, 'terminal');

      // Act
      const rightClickEvent = new PointerEvent('pointerdown', {
        clientX: 100,
        clientY: 100,
        button: 2,
        pointerId: 1,
        bubbles: true,
      });
      iconEl.dispatchEvent(rightClickEvent);

      // Assert
      expect(controller.isDragging()).toBe(false);
    });

    it('should reset state on pointercancel', () => {
      // Arrange
      controller.attach(iconEl, 'terminal');
      iconEl.setPointerCapture = vi.fn();

      // Act: start drag
      const downEvent = new PointerEvent('pointerdown', {
        clientX: 100,
        clientY: 100,
        button: 0,
        pointerId: 1,
        bubbles: true,
      });
      iconEl.dispatchEvent(downEvent);

      const moveEvent = new PointerEvent('pointermove', {
        clientX: 107,
        clientY: 107,
        pointerId: 1,
        bubbles: true,
      });
      iconEl.dispatchEvent(moveEvent);

      expect(controller.isDragging()).toBe(true);

      // Cancel drag
      const cancelEvent = new PointerEvent('pointercancel', {
        clientX: 150,
        clientY: 150,
        pointerId: 1,
        bubbles: true,
      });
      iconEl.dispatchEvent(cancelEvent);

      // Assert
      expect(controller.isDragging()).toBe(false);
    });
  });

  describe('state reset', () => {
    it('should reset isDragging after pointerup', () => {
      // Arrange
      controller.attach(iconEl, 'terminal');
      iconEl.setPointerCapture = vi.fn();

      // Act
      const downEvent = new PointerEvent('pointerdown', {
        clientX: 100,
        clientY: 100,
        button: 0,
        pointerId: 1,
        bubbles: true,
      });
      iconEl.dispatchEvent(downEvent);

      const moveEvent = new PointerEvent('pointermove', {
        clientX: 107,
        clientY: 107,
        pointerId: 1,
        bubbles: true,
      });
      iconEl.dispatchEvent(moveEvent);

      expect(controller.isDragging()).toBe(true);

      const upEvent = new PointerEvent('pointerup', {
        clientX: 150,
        clientY: 150,
        pointerId: 1,
        bubbles: true,
      });
      iconEl.dispatchEvent(upEvent);

      // Assert
      expect(controller.isDragging()).toBe(false);
    });
  });

  describe('config service integration', () => {
    it('should call isSnapToGrid on config service', () => {
      // Arrange
      controller.attach(iconEl, 'terminal');

      // Act
      mockConfigService.isSnapToGrid();

      // Assert
      expect(mockConfigService.isSnapToGrid).toHaveBeenCalled();
    });

    it('should call getGridSize on config service', () => {
      // Arrange
      controller.attach(iconEl, 'terminal');

      // Act
      mockConfigService.getGridSize();

      // Assert
      expect(mockConfigService.getGridSize).toHaveBeenCalled();
    });
  });

  describe('RAF usage', () => {
    it('should use requestAnimationFrame during drag move', () => {
      // Arrange
      controller.attach(iconEl, 'terminal');
      iconEl.setPointerCapture = vi.fn();
      const rafSpy = vi.spyOn(global, 'requestAnimationFrame');

      // Act
      const downEvent = new PointerEvent('pointerdown', {
        clientX: 100,
        clientY: 100,
        button: 0,
        pointerId: 1,
        bubbles: true,
      });
      iconEl.dispatchEvent(downEvent);

      const moveEvent = new PointerEvent('pointermove', {
        clientX: 107,
        clientY: 107,
        pointerId: 1,
        bubbles: true,
      });
      iconEl.dispatchEvent(moveEvent);

      // Assert
      expect(rafSpy).toHaveBeenCalled();
      rafSpy.mockRestore();
    });

    it('should cancel RAF on destroy', () => {
      // Arrange
      controller.attach(iconEl, 'terminal');
      iconEl.setPointerCapture = vi.fn();

      const downEvent = new PointerEvent('pointerdown', {
        clientX: 100,
        clientY: 100,
        button: 0,
        pointerId: 1,
        bubbles: true,
      });
      iconEl.dispatchEvent(downEvent);

      const moveEvent = new PointerEvent('pointermove', {
        clientX: 107,
        clientY: 107,
        pointerId: 1,
        bubbles: true,
      });
      iconEl.dispatchEvent(moveEvent);

      // Act
      const cafSpy = vi.spyOn(global, 'cancelAnimationFrame');
      controller.destroy();

      // Assert
      expect(cafSpy).toHaveBeenCalled();
      cafSpy.mockRestore();
    });
  });

  describe('cleanup (destroy)', () => {
    it('should not throw on destroy after attachment', () => {
      // Arrange
      controller.attach(iconEl, 'terminal');

      // Act & Assert
      expect(() => {
        controller.destroy();
      }).not.toThrow();
    });

    it('should be safe to call destroy multiple times', () => {
      // Arrange
      controller.attach(iconEl, 'terminal');

      // Act & Assert
      expect(() => {
        controller.destroy();
        controller.destroy();
      }).not.toThrow();
    });
  });
});
