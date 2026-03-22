/**
 * domain/__tests__/ZoomController.test.ts
 * Unit tests for ZoomController — zoom operations
 * BDD/AAA pattern with Vitest
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ZoomController } from '../ZoomController';
import { ImageTransform } from '../../ImageTransform';

describe('ZoomController', () => {
  let zoomController: ZoomController;
  let mockTransform: ImageTransform;

  beforeEach(() => {
    // Arrange
    mockTransform = new ImageTransform();
    zoomController = new ZoomController(mockTransform);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('zoomIn', () => {
    it('should zoom in when allowed', () => {
      // Arrange
      const zoomSpy = vi.spyOn(mockTransform, 'zoom');

      // Act
      zoomController.zoomIn(800, 600);

      // Assert
      expect(zoomSpy).toHaveBeenCalledWith(1, 400, 300);
    });

    it('should not zoom in when at maximum zoom', () => {
      // Arrange
      // Force zoom to maximum (8.0)
      mockTransform.zoom(70, 400, 400);
      const zoomSpy = vi.spyOn(mockTransform, 'zoom');
      zoomSpy.mockClear();

      // Act
      zoomController.zoomIn(800, 600);

      // Assert
      expect(zoomSpy).not.toHaveBeenCalled();
    });

    it('should zoom in at center of container', () => {
      // Arrange
      const zoomSpy = vi.spyOn(mockTransform, 'zoom');

      // Act
      zoomController.zoomIn(1000, 500);

      // Assert
      expect(zoomSpy).toHaveBeenCalledWith(1, 500, 250);
    });

    it('should handle various container sizes', () => {
      // Arrange
      const zoomSpy = vi.spyOn(mockTransform, 'zoom');

      // Act
      zoomController.zoomIn(640, 480);

      // Assert
      expect(zoomSpy).toHaveBeenCalledWith(1, 320, 240);
    });

    it('should zoom in multiple times', () => {
      // Arrange
      const zoomSpy = vi.spyOn(mockTransform, 'zoom');

      // Act
      zoomController.zoomIn(800, 600);
      zoomController.zoomIn(800, 600);
      zoomController.zoomIn(800, 600);

      // Assert
      expect(zoomSpy).toHaveBeenCalledTimes(3);
    });
  });

  describe('zoomOut', () => {
    it('should zoom out when allowed', () => {
      // Arrange
      // First zoom in to be able to zoom out
      mockTransform.zoom(3, 400, 400);
      const zoomSpy = vi.spyOn(mockTransform, 'zoom');
      zoomSpy.mockClear();

      // Act
      zoomController.zoomOut(800, 600);

      // Assert
      expect(zoomSpy).toHaveBeenCalledWith(-1, 400, 300);
    });

    it('should not zoom out when at minimum zoom', () => {
      // Arrange
      // Force zoom to minimum (0.1)
      mockTransform.zoom(-100, 400, 400);
      const zoomSpy = vi.spyOn(mockTransform, 'zoom');
      zoomSpy.mockClear();

      // Act
      zoomController.zoomOut(800, 600);

      // Assert
      expect(zoomSpy).not.toHaveBeenCalled();
    });

    it('should zoom out at center of container', () => {
      // Arrange
      mockTransform.zoom(3, 400, 400);
      const zoomSpy = vi.spyOn(mockTransform, 'zoom');
      zoomSpy.mockClear();

      // Act
      zoomController.zoomOut(1000, 500);

      // Assert
      expect(zoomSpy).toHaveBeenCalledWith(-1, 500, 250);
    });

    it('should handle various container sizes', () => {
      // Arrange
      mockTransform.zoom(3, 400, 400);
      const zoomSpy = vi.spyOn(mockTransform, 'zoom');
      zoomSpy.mockClear();

      // Act
      zoomController.zoomOut(640, 480);

      // Assert
      expect(zoomSpy).toHaveBeenCalledWith(-1, 320, 240);
    });

    it('should zoom out multiple times', () => {
      // Arrange
      mockTransform.zoom(30, 400, 400); // Zoom way in
      const zoomSpy = vi.spyOn(mockTransform, 'zoom');
      zoomSpy.mockClear();

      // Act
      zoomController.zoomOut(800, 600);
      zoomController.zoomOut(800, 600);
      zoomController.zoomOut(800, 600);

      // Assert
      expect(zoomSpy).toHaveBeenCalledTimes(3);
    });
  });

  describe('reset', () => {
    it('should reset transform to default state', () => {
      // Arrange
      mockTransform.zoom(5, 400, 400);
      const resetSpy = vi.spyOn(mockTransform, 'reset');

      // Act
      zoomController.reset();

      // Assert
      expect(resetSpy).toHaveBeenCalledOnce();
      expect(mockTransform.getTransform().zoom).toBe(1);
      expect(mockTransform.getTransform().panX).toBe(0);
      expect(mockTransform.getTransform().panY).toBe(0);
    });

    it('should clear zoom and pan', () => {
      // Arrange
      mockTransform.zoom(3, 400, 400);
      mockTransform.pan(100, 50);

      // Act
      zoomController.reset();

      // Assert
      const transform = mockTransform.getTransform();
      expect(transform.zoom).toBe(1);
      expect(transform.panX).toBe(0);
      expect(transform.panY).toBe(0);
    });

    it('should be idempotent', () => {
      // Arrange
      const resetSpy = vi.spyOn(mockTransform, 'reset');

      // Act
      zoomController.reset();
      zoomController.reset();
      zoomController.reset();

      // Assert
      expect(resetSpy).toHaveBeenCalledTimes(3);
    });
  });

  describe('fitToWindow', () => {
    it('should fit image to window when larger', () => {
      // Arrange
      const fitSpy = vi.spyOn(mockTransform, 'fitToWindow');

      // Act
      zoomController.fitToWindow(3000, 2000, 800, 600);

      // Assert
      expect(fitSpy).toHaveBeenCalledWith(3000, 2000, 800, 600);
    });

    it('should fit image when smaller than window', () => {
      // Arrange
      const fitSpy = vi.spyOn(mockTransform, 'fitToWindow');

      // Act
      zoomController.fitToWindow(400, 300, 800, 600);

      // Assert
      expect(fitSpy).toHaveBeenCalledWith(400, 300, 800, 600);
    });

    it('should handle portrait orientation', () => {
      // Arrange
      const fitSpy = vi.spyOn(mockTransform, 'fitToWindow');

      // Act
      zoomController.fitToWindow(800, 1200, 600, 800);

      // Assert
      expect(fitSpy).toHaveBeenCalledWith(800, 1200, 600, 800);
    });

    it('should handle landscape orientation', () => {
      // Arrange
      const fitSpy = vi.spyOn(mockTransform, 'fitToWindow');

      // Act
      zoomController.fitToWindow(1600, 900, 800, 600);

      // Assert
      expect(fitSpy).toHaveBeenCalledWith(1600, 900, 800, 600);
    });

    it('should handle square image', () => {
      // Arrange
      const fitSpy = vi.spyOn(mockTransform, 'fitToWindow');

      // Act
      zoomController.fitToWindow(1000, 1000, 800, 600);

      // Assert
      expect(fitSpy).toHaveBeenCalledWith(1000, 1000, 800, 600);
    });

    it('should handle very small window', () => {
      // Arrange
      const fitSpy = vi.spyOn(mockTransform, 'fitToWindow');

      // Act
      zoomController.fitToWindow(3000, 3000, 100, 100);

      // Assert
      expect(fitSpy).toHaveBeenCalledWith(3000, 3000, 100, 100);
    });
  });

  describe('actualSize', () => {
    it('should reset to actual size', () => {
      // Arrange
      mockTransform.zoom(5, 400, 400);
      const resetSpy = vi.spyOn(mockTransform, 'reset');

      // Act
      zoomController.actualSize();

      // Assert
      expect(resetSpy).toHaveBeenCalledOnce();
    });

    it('should be equivalent to reset', () => {
      // Arrange
      mockTransform.zoom(5, 400, 400);

      // Act
      zoomController.actualSize();
      const afterActualSize = mockTransform.getTransform();

      // Assert
      expect(afterActualSize.zoom).toBe(1);
      expect(afterActualSize.panX).toBe(0);
      expect(afterActualSize.panY).toBe(0);
    });
  });

  describe('controls getter', () => {
    it('should return zoom controls status', () => {
      // Arrange & Act
      const controls = zoomController.controls;

      // Assert
      expect(controls).toHaveProperty('canZoomIn');
      expect(controls).toHaveProperty('canZoomOut');
      expect(controls).toHaveProperty('zoomPercentage');
    });

    it('should allow zoom in at initial state', () => {
      // Arrange & Act
      const controls = zoomController.controls;

      // Assert
      expect(controls.canZoomIn).toBe(true);
    });

    it('should allow zoom out at initial state', () => {
      // Arrange & Act
      // Initial zoom is 1.0, minZoom is 0.1, so canZoomOut should be true
      const controls = zoomController.controls;

      // Assert
      expect(controls.canZoomOut).toBe(true);
    });

    it('should show correct zoom percentage initially', () => {
      // Arrange & Act
      const controls = zoomController.controls;

      // Assert
      expect(controls.zoomPercentage).toBe(100);
    });

    it('should update controls after zoom in', () => {
      // Arrange
      zoomController.zoomIn(800, 600);

      // Act
      const controls = zoomController.controls;

      // Assert
      expect(controls.canZoomIn).toBe(true);
      expect(controls.canZoomOut).toBe(true);
      expect(controls.zoomPercentage).toBeGreaterThan(100);
    });

    it('should reflect disabled zoom in at maximum', () => {
      // Arrange
      mockTransform.zoom(70, 400, 400);

      // Act
      const controls = zoomController.controls;

      // Assert
      expect(controls.canZoomIn).toBe(false);
      expect(controls.canZoomOut).toBe(true);
    });

    it('should reflect disabled zoom out at minimum', () => {
      // Arrange
      mockTransform.zoom(-100, 400, 400);

      // Act
      const controls = zoomController.controls;

      // Assert
      expect(controls.canZoomIn).toBe(true);
      expect(controls.canZoomOut).toBe(false);
    });
  });

  describe('cssTransform getter', () => {
    it('should return valid CSS transform string', () => {
      // Arrange & Act
      const css = zoomController.cssTransform;

      // Assert
      expect(typeof css).toBe('string');
      expect(css).toContain('scale3d');
      expect(css).toContain('translate3d');
    });

    it('should contain correct initial values', () => {
      // Arrange & Act
      const css = zoomController.cssTransform;

      // Assert
      expect(css).toContain('scale3d(1, 1, 1)');
      expect(css).toContain('translate3d(0px, 0px, 0)');
    });

    it('should reflect zoom changes', () => {
      // Arrange
      zoomController.zoomIn(800, 600);

      // Act
      const css = zoomController.cssTransform;

      // Assert
      expect(css).toContain('scale3d');
      expect(css).not.toContain('scale3d(1, 1, 1)');
    });

    it('should include pan values', () => {
      // Arrange
      mockTransform.zoom(2, 400, 300);
      mockTransform.pan(50, 75);

      // Act
      const css = zoomController.cssTransform;

      // Assert
      expect(css).toContain('translate3d');
      expect(css).not.toContain('translate3d(0px, 0px, 0)');
    });
  });

  describe('workflow integration', () => {
    it('should handle zoom in then fit to window', () => {
      // Arrange
      const canZoomInBefore = zoomController.controls.canZoomIn;

      // Act
      zoomController.zoomIn(800, 600);
      zoomController.fitToWindow(2000, 1500, 800, 600);

      // Assert
      expect(canZoomInBefore).toBe(true);
      expect(zoomController.controls.canZoomOut).toBe(true);
    });

    it('should handle multiple zoom operations followed by reset', () => {
      // Arrange & Act
      zoomController.zoomIn(800, 600);
      zoomController.zoomIn(800, 600);
      zoomController.zoomOut(800, 600);
      zoomController.reset();

      // Assert
      expect(zoomController.controls.zoomPercentage).toBe(100);
      expect(zoomController.controls.canZoomOut).toBe(true); // Can zoom out from 1.0
    });

    it('should return to fit state through reset', () => {
      // Arrange
      zoomController.fitToWindow(2000, 1500, 800, 600);
      void zoomController.controls; // capture state before fit for test context

      // Act
      zoomController.reset();

      // Assert
      expect(zoomController.controls.zoomPercentage).toBe(100);
      expect(zoomController.controls.canZoomOut).toBe(true); // Can zoom out from 1.0
    });
  });

  describe('edge cases', () => {
    it('should handle zero container dimensions gracefully', () => {
      // Arrange & Act & Assert
      expect(() => zoomController.zoomIn(0, 0)).not.toThrow();
    });

    it('should handle very large container dimensions', () => {
      // Arrange & Act & Assert
      expect(() => zoomController.zoomIn(10000, 10000)).not.toThrow();
    });

    it('should handle extreme image dimensions for fitToWindow', () => {
      // Arrange & Act & Assert
      expect(() => zoomController.fitToWindow(100000, 100000, 800, 600)).not.toThrow();
    });

    it('should maintain stability through rapid operations', () => {
      // Arrange
      const operations = 50;

      // Act & Assert
      expect(() => {
        for (let i = 0; i < operations; i++) {
          if (zoomController.controls.canZoomIn) {
            zoomController.zoomIn(800, 600);
          } else if (zoomController.controls.canZoomOut) {
            zoomController.zoomOut(800, 600);
          }
        }
      }).not.toThrow();
    });
  });
});
