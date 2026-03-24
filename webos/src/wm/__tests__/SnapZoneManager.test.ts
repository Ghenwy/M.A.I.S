/**
 * SnapZoneManager.test.ts
 * Unit tests for SnapZoneManager snap zone detection and preview rendering.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { SnapZoneManager, getSnapZoneManager } from '../SnapZoneManager';
import type { SnapZone } from '../SnapZoneManager';

type SnapZoneManagerSingleton = typeof SnapZoneManager & {
  instance: SnapZoneManager | null;
};

function getSingletonClass(): SnapZoneManagerSingleton {
  return SnapZoneManager as unknown as SnapZoneManagerSingleton;
}

function expectSnapZone(zone: SnapZone | null): SnapZone {
  expect(zone).not.toBeNull();
  return zone as SnapZone;
}

// Reset singleton between tests
function resetSingleton(): SnapZoneManager {
  // Access private static field via type cast
  getSingletonClass().instance = null;
  return SnapZoneManager.getInstance();
}

const W = 1280;
const H = 800;
const THRESHOLD = 16;
const PANEL_H = 30;
const DOCK_H = 80;

describe('SnapZoneManager', () => {
  let mgr: SnapZoneManager;

  beforeEach(() => {
    mgr = resetSingleton();
  });

  afterEach(() => {
    // Clean up any preview elements left in DOM
    document.querySelectorAll('.os-snap-preview').forEach((element) => element.remove());
    getSingletonClass().instance = null;
  });

  // -------------------------------------------------------------------------
  // Singleton
  // -------------------------------------------------------------------------

  describe('getInstance()', () => {
    it('should return the same instance on repeated calls', () => {
      // Arrange + Act
      const a = SnapZoneManager.getInstance();
      const b = SnapZoneManager.getInstance();

      // Assert
      expect(a).toBe(b);
    });
  });

  // -------------------------------------------------------------------------
  // checkSnap
  // -------------------------------------------------------------------------

  describe('checkSnap()', () => {
    it('should return left-half zone when cursor is within left threshold', () => {
      // Arrange
      const x = THRESHOLD - 1; // inside left threshold
      const y = 200; // mid-screen — not corner

      // Act
      const zone = mgr.checkSnap(x, y, W, H, THRESHOLD, PANEL_H, DOCK_H);

      // Assert
      expect(expectSnapZone(zone).name).toBe('left-half');
    });

    it('should return right-half zone when cursor is near right edge', () => {
      // Arrange
      const x = W - THRESHOLD + 1;
      const y = 200;

      // Act
      const zone = mgr.checkSnap(x, y, W, H, THRESHOLD, PANEL_H, DOCK_H);

      // Assert
      expect(expectSnapZone(zone).name).toBe('right-half');
    });

    it('should return maximize zone when cursor is near top edge (not corner)', () => {
      // Arrange — not within left/right threshold
      const x = W / 2;
      const y = PANEL_H + THRESHOLD - 1; // near top

      // Act
      const zone = mgr.checkSnap(x, y, W, H, THRESHOLD, PANEL_H, DOCK_H);

      // Assert
      expect(expectSnapZone(zone).name).toBe('maximize');
    });

    it('should return null for cursor in center (no snap)', () => {
      // Arrange
      const x = W / 2;
      const y = H / 2;

      // Act
      const zone = mgr.checkSnap(x, y, W, H, THRESHOLD, PANEL_H, DOCK_H);

      // Assert
      expect(zone).toBeNull();
    });

    it('should return top-left zone when cursor is in top-left corner', () => {
      // Arrange
      const x = THRESHOLD - 1;
      const y = PANEL_H + THRESHOLD - 1;

      // Act
      const zone = mgr.checkSnap(x, y, W, H, THRESHOLD, PANEL_H, DOCK_H);

      // Assert
      expect(expectSnapZone(zone).name).toBe('top-left');
    });

    it('should return top-right zone when cursor is in top-right corner', () => {
      // Arrange
      const x = W - THRESHOLD + 1;
      const y = PANEL_H + THRESHOLD - 1;

      // Act
      const zone = mgr.checkSnap(x, y, W, H, THRESHOLD, PANEL_H, DOCK_H);

      // Assert
      expect(expectSnapZone(zone).name).toBe('top-right');
    });
  });

  // -------------------------------------------------------------------------
  // getZoneBounds
  // -------------------------------------------------------------------------

  describe('getZoneBounds()', () => {
    it('should return correct bounds for left-half zone', () => {
      // Arrange + Act
      const bounds = mgr.getZoneBounds('left-half', W, H, PANEL_H, DOCK_H);

      // Assert
      expect(bounds.x).toBe(0);
      expect(bounds.y).toBe(PANEL_H);
      expect(bounds.width).toBe(W / 2);
      expect(bounds.height).toBe(H - PANEL_H - DOCK_H);
    });

    it('should return correct bounds for right-half zone', () => {
      // Arrange + Act
      const bounds = mgr.getZoneBounds('right-half', W, H, PANEL_H, DOCK_H);

      // Assert
      expect(bounds.x).toBe(W / 2);
      expect(bounds.y).toBe(PANEL_H);
      expect(bounds.width).toBe(W / 2);
      expect(bounds.height).toBe(H - PANEL_H - DOCK_H);
    });

    it('should return full container bounds for maximize zone', () => {
      // Arrange + Act
      const bounds = mgr.getZoneBounds('maximize', W, H, PANEL_H, DOCK_H);

      // Assert
      expect(bounds.x).toBe(0);
      expect(bounds.y).toBe(PANEL_H);
      expect(bounds.width).toBe(W);
      expect(bounds.height).toBe(H - PANEL_H - DOCK_H);
    });

    it('should return quarter bounds for top-left zone', () => {
      // Arrange + Act
      const bounds = mgr.getZoneBounds('top-left', W, H, PANEL_H, DOCK_H);
      const workH = H - PANEL_H - DOCK_H;

      // Assert
      expect(bounds.x).toBe(0);
      expect(bounds.y).toBe(PANEL_H);
      expect(bounds.width).toBe(W / 2);
      expect(bounds.height).toBe(workH / 2);
    });
  });

  // -------------------------------------------------------------------------
  // showPreview / hidePreview
  // -------------------------------------------------------------------------

  describe('showPreview()', () => {
    it('should append a .os-snap-preview element to the container', () => {
      // Arrange
      const container = document.createElement('div');
      document.body.appendChild(container);
      const zone = mgr.getZoneBounds('left-half', W, H, PANEL_H, DOCK_H);

      // Act
      mgr.showPreview(zone, container);

      // Assert
      expect(container.querySelector('.os-snap-preview')).not.toBeNull();
      container.remove();
    });

    it('should attempt to set zone position via cssText assignment on preview element', () => {
      // jsdom rejects cssText containing CSS custom properties (var(--...)),
      // so we intercept the cssText setter via a spy to verify the contract.
      // Arrange
      const container = document.createElement('div');
      document.body.appendChild(container);
      const zone = mgr.getZoneBounds('right-half', W, H, PANEL_H, DOCK_H);

      let capturedCssText = '';
      const origCreateElement = document.createElement.bind(document);
      vi.spyOn(document, 'createElement').mockImplementationOnce((tag: string) => {
        const el = origCreateElement(tag);
        // Walk the prototype chain to find where cssText is actually defined.
        // jsdom places it as an own property on the CSSStyleDeclaration instance,
        // not on Object.getPrototypeOf(el.style), so we search up the chain.
        let proto: object | null = el.style;
        let descriptor: PropertyDescriptor | undefined;
        while (proto !== null) {
          descriptor = Object.getOwnPropertyDescriptor(proto, 'cssText');
          if (descriptor) break;
          proto = Object.getPrototypeOf(proto) as object | null;
        }
        Object.defineProperty(el.style, 'cssText', {
          get: descriptor?.get ?? (() => capturedCssText),
          set(value: string) {
            capturedCssText = value;
            descriptor?.set?.call(this, value);
          },
          configurable: true,
        });
        return el;
      });

      // Act
      mgr.showPreview(zone, container);

      // Assert — cssText string should encode position/size for the zone
      expect(capturedCssText).toContain(`left: ${zone.x}px`);
      expect(capturedCssText).toContain(`top: ${zone.y}px`);
      expect(capturedCssText).toContain(`width: ${zone.width}px`);
      expect(capturedCssText).toContain(`height: ${zone.height}px`);
      container.remove();
    });
  });

  describe('hidePreview()', () => {
    it('should remove the preview element from DOM', () => {
      // Arrange
      const container = document.createElement('div');
      document.body.appendChild(container);
      const zone = mgr.getZoneBounds('left-half', W, H, PANEL_H, DOCK_H);
      mgr.showPreview(zone, container);
      expect(container.querySelector('.os-snap-preview')).not.toBeNull();

      // Act
      mgr.hidePreview();

      // Assert
      expect(container.querySelector('.os-snap-preview')).toBeNull();
      container.remove();
    });

    it('should not throw when called with no active preview', () => {
      // Arrange — no preview shown

      // Act + Assert
      expect(() => mgr.hidePreview()).not.toThrow();
    });
  });

  // -------------------------------------------------------------------------
  // getSnapZoneManager helper
  // -------------------------------------------------------------------------

  describe('getSnapZoneManager()', () => {
    it('should return the singleton SnapZoneManager instance', () => {
      // Arrange + Act
      const instance = getSnapZoneManager();

      // Assert
      expect(instance).toBe(SnapZoneManager.getInstance());
    });
  });
});
