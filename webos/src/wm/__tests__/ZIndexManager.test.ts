import { describe, it, expect, beforeEach } from 'vitest';
import { ZIndexManager } from '../ZIndexManager';
import { Z_LAYERS } from '../types';

describe('ZIndexManager', () => {
  beforeEach(() => {
    ZIndexManager.reset();
  });

  describe('getNextZIndex', () => {
    it('should return a value greater than WINDOW base layer', () => {
      const z = ZIndexManager.getNextZIndex();
      expect(z).toBeGreaterThan(Z_LAYERS.WINDOW);
    });

    it('should return incrementing values on successive calls', () => {
      const first = ZIndexManager.getNextZIndex();
      const second = ZIndexManager.getNextZIndex();
      const third = ZIndexManager.getNextZIndex();
      expect(second).toBe(first + 1);
      expect(third).toBe(second + 1);
    });
  });

  describe('getLayerBase', () => {
    it('should return the correct base value for WINDOW layer', () => {
      expect(ZIndexManager.getLayerBase('WINDOW')).toBe(1000);
    });

    it('should return the correct base value for MODAL layer', () => {
      expect(ZIndexManager.getLayerBase('MODAL')).toBe(8000);
    });

    it('should return the correct base value for TOAST layer', () => {
      expect(ZIndexManager.getLayerBase('TOAST')).toBe(9000);
    });
  });

  describe('raise', () => {
    it('should set element zIndex to next incrementing value', () => {
      const el = { style: { zIndex: '' } } as unknown as HTMLElement;
      const before = ZIndexManager.getNextZIndex();
      ZIndexManager.reset();
      const z = ZIndexManager.raise('win-1', el);
      expect(el.style.zIndex).toBe(String(z));
      expect(z).toBe(before);
    });

    it('should return a higher value on second raise', () => {
      const el1 = { style: { zIndex: '' } } as unknown as HTMLElement;
      const el2 = { style: { zIndex: '' } } as unknown as HTMLElement;
      const z1 = ZIndexManager.raise('win-1', el1);
      const z2 = ZIndexManager.raise('win-2', el2);
      expect(z2).toBeGreaterThan(z1);
    });
  });

  describe('reset', () => {
    it('should reset counter to WINDOW base', () => {
      ZIndexManager.getNextZIndex();
      ZIndexManager.getNextZIndex();
      ZIndexManager.reset();
      const z = ZIndexManager.getNextZIndex();
      expect(z).toBe(Z_LAYERS.WINDOW + 1);
    });
  });
});
