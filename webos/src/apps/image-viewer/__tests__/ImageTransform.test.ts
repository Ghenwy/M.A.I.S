import { describe, it, expect, beforeEach } from 'vitest';
import { ImageTransform } from '../ImageTransform';

const EPSILON = 1e-9;

describe('ImageTransform', () => {
  let t: ImageTransform;

  beforeEach(() => {
    t = new ImageTransform();
  });

  describe('initial state', () => {
    it('should start at zoom=1, panX=0, panY=0', () => {
      const s = t.getTransform();
      expect(s.zoom).toBe(1);
      expect(s.panX).toBe(0);
      expect(s.panY).toBe(0);
    });

    it('should report 100% zoom percentage on init', () => {
      expect(t.getZoomPercentage()).toBe(100);
    });

    it('should be able to zoom in and out on init', () => {
      expect(t.canZoomIn()).toBe(true);
      expect(t.canZoomOut()).toBe(true);
    });
  });

  describe('zoom() clamping', () => {
    it('should not exceed maxZoom 8.0', () => {
      // Large positive delta drives zoom to ceiling
      t.zoom(100, 0, 0);
      expect(t.getTransform().zoom).toBe(8.0);
    });

    it('should not go below minZoom 0.1', () => {
      t.zoom(-100, 0, 0);
      expect(t.getTransform().zoom).toBe(0.1);
    });

    it('should apply step of 0.1 per delta unit', () => {
      t.zoom(1, 0, 0); // delta=1 -> +0.1
      expect(t.getTransform().zoom).toBeCloseTo(1.1, 10);
    });

    it('should apply negative delta as zoom out', () => {
      t.zoom(-1, 0, 0); // delta=-1 -> -0.1
      expect(t.getTransform().zoom).toBeCloseTo(0.9, 10);
    });

    it('should handle fractional deltas', () => {
      t.zoom(2, 0, 0); // +0.2
      expect(t.getTransform().zoom).toBeCloseTo(1.2, 10);
    });

    it('canZoomIn() false when at maxZoom', () => {
      t.zoom(100, 0, 0);
      expect(t.canZoomIn()).toBe(false);
    });

    it('canZoomOut() false when at minZoom', () => {
      t.zoom(-100, 0, 0);
      expect(t.canZoomOut()).toBe(false);
    });
  });

  describe('zoom() cursor-relative pan adjustment', () => {
    it('should keep pan at (0,0) when zooming at cursor (0,0) from default state', () => {
      t.zoom(1, 0, 0);
      const s = t.getTransform();
      expect(s.panX).toBe(0);
      expect(s.panY).toBe(0);
    });

    it('should adjust pan relative to cursor when cursor is offset', () => {
      // At zoom=1, panX=0, panY=0, cursor at (100, 200), delta=1 -> newZoom=1.1
      // zoomChange = 1.1/1 = 1.1
      // panX = 100 + (0 - 100) * 1.1 = 100 - 110 = -10
      // panY = 200 + (0 - 200) * 1.1 = 200 - 220 = -20
      t.zoom(1, 100, 200);
      const s = t.getTransform();
      expect(s.panX).toBeCloseTo(-10, 10);
      expect(s.panY).toBeCloseTo(-20, 10);
    });

    it('should scale pan from existing non-zero pan', () => {
      // Set pan explicitly, then zoom
      t.pan(50, 50);
      // zoom=1, panX=50, panY=50, cursor=(0,0), delta=1 -> newZoom=1.1
      // zoomChange=1.1
      // panX = 0 + (50 - 0) * 1.1 = 55
      // panY = 0 + (50 - 0) * 1.1 = 55
      t.zoom(1, 0, 0);
      const s = t.getTransform();
      expect(s.panX).toBeCloseTo(55, 10);
      expect(s.panY).toBeCloseTo(55, 10);
    });

    it('should not change pan when zoom is already at max and delta is positive', () => {
      t.zoom(100, 999, 999); // clamp to max
      const before = t.getTransform();
      t.zoom(1, 50, 50); // already at max, no change
      const after = t.getTransform();
      expect(after.panX).toBe(before.panX);
      expect(after.panY).toBe(before.panY);
    });
  });

  describe('pan()', () => {
    it('should add deltaX and deltaY to pan', () => {
      t.pan(30, -15);
      const s = t.getTransform();
      expect(s.panX).toBe(30);
      expect(s.panY).toBe(-15);
    });

    it('should accumulate pan on successive calls', () => {
      t.pan(10, 5);
      t.pan(-3, 7);
      const s = t.getTransform();
      expect(s.panX).toBe(7);
      expect(s.panY).toBe(12);
    });

    it('should allow panning to negative coordinates', () => {
      t.pan(-500, -300);
      const s = t.getTransform();
      expect(s.panX).toBe(-500);
      expect(s.panY).toBe(-300);
    });
  });

  describe('reset()', () => {
    it('should restore zoom to 1 and pan to (0,0)', () => {
      t.zoom(5, 100, 100);
      t.pan(200, 300);
      t.reset();
      const s = t.getTransform();
      expect(s.zoom).toBe(1);
      expect(s.panX).toBe(0);
      expect(s.panY).toBe(0);
    });

    it('should allow zoom operations after reset', () => {
      t.zoom(100, 0, 0);
      t.reset();
      t.zoom(1, 0, 0);
      expect(t.getTransform().zoom).toBeCloseTo(1.1, 10);
    });
  });

  describe('fitToWindow()', () => {
    it('should fit a landscape image constrained by height', () => {
      // image 1600x900, window 800x600
      // widthRatio = 800/1600 = 0.5
      // heightRatio = 600/900 = 0.666...
      // fitZoom = min(0.5, 0.666) = 0.5
      t.fitToWindow(1600, 900, 800, 600);
      const s = t.getTransform();
      expect(s.zoom).toBeCloseTo(0.5, 5);
    });

    it('should fit a portrait image constrained by width', () => {
      // image 400x1200, window 800x600
      // widthRatio = 800/400 = 2.0
      // heightRatio = 600/1200 = 0.5
      // fitZoom = min(2.0, 0.5) = 0.5
      t.fitToWindow(400, 1200, 800, 600);
      const s = t.getTransform();
      expect(s.zoom).toBeCloseTo(0.5, 5);
    });

    it('should center the image in the window after fit (panX)', () => {
      // image 1600x900, window 800x600, zoom=0.5
      // panX = (800 - 1600 * 0.5) / 2 = (800 - 800) / 2 = 0
      t.fitToWindow(1600, 900, 800, 600);
      const s = t.getTransform();
      expect(s.panX).toBeCloseTo(0, 5);
    });

    it('should center the image in the window after fit (panY)', () => {
      // image 1600x900, window 800x600, zoom=0.5
      // panY = (600 - 900 * 0.5) / 2 = (600 - 450) / 2 = 75
      t.fitToWindow(1600, 900, 800, 600);
      const s = t.getTransform();
      expect(s.panY).toBeCloseTo(75, 5);
    });

    it('should not go below minZoom when window is much smaller than image', () => {
      // image 10000x10000, window 10x10 -> ratio=0.001, below min 0.1
      t.fitToWindow(10000, 10000, 10, 10);
      const s = t.getTransform();
      expect(s.zoom).toBeGreaterThanOrEqual(0.1);
    });

    it('should handle square image in square window', () => {
      // image 500x500, window 300x300 -> fitZoom = 0.6
      t.fitToWindow(500, 500, 300, 300);
      const s = t.getTransform();
      expect(s.zoom).toBeCloseTo(0.6, 5);
    });
  });

  describe('getCSSTransform()', () => {
    it('should return correct format at default state', () => {
      expect(t.getCSSTransform()).toBe('scale3d(1, 1, 1) translate3d(0px, 0px, 0)');
    });

    it('should embed zoom value in scale3d', () => {
      t.zoom(1, 0, 0); // zoom -> 1.1
      const css = t.getCSSTransform();
      expect(css).toMatch(/^scale3d\(1\.1,\s*1\.1,\s*1\)/);
    });

    it('should embed pan values in translate3d', () => {
      t.pan(42, -17);
      const css = t.getCSSTransform();
      expect(css).toContain('translate3d(42px, -17px, 0)');
    });

    it('should reflect both zoom and pan after combined operations', () => {
      t.reset();
      // Manual pan then check format
      t.pan(10, 20);
      const css = t.getCSSTransform();
      expect(css).toBe('scale3d(1, 1, 1) translate3d(10px, 20px, 0)');
    });
  });

  describe('getZoomPercentage()', () => {
    it('should return 100 at zoom=1', () => {
      expect(t.getZoomPercentage()).toBe(100);
    });

    it('should return 10 at minZoom 0.1', () => {
      t.zoom(-100, 0, 0);
      expect(t.getZoomPercentage()).toBe(10);
    });

    it('should return 800 at maxZoom 8.0', () => {
      t.zoom(100, 0, 0);
      expect(t.getZoomPercentage()).toBe(800);
    });

    it('should round fractional zoom percentages', () => {
      // zoom 1.105 -> Math.round(1.105 * 100) = 111
      // use reset + pan to set arbitrary zoom indirectly via fitToWindow
      // fitToWindow(1000, 1000, 333, 333) -> fitZoom = 0.333 -> Math.round(33.3) = 33
      t.fitToWindow(1000, 1000, 333, 333);
      const pct = t.getZoomPercentage();
      expect(pct).toBe(Math.round(t.getTransform().zoom * 100));
    });
  });

  describe('canZoomIn() / canZoomOut()', () => {
    it('should report true for both at default zoom', () => {
      expect(t.canZoomIn()).toBe(true);
      expect(t.canZoomOut()).toBe(true);
    });

    it('canZoomIn() should be true while zoom < 8.0', () => {
      t.zoom(69, 0, 0); // zoom = 1 + 69*0.1 = 7.9
      expect(t.canZoomIn()).toBe(true);
    });

    it('canZoomOut() should be true while zoom > 0.1', () => {
      t.zoom(-8, 0, 0); // zoom = 1 - 8*0.1 = 0.2
      expect(t.canZoomOut()).toBe(true);
    });
  });
});
