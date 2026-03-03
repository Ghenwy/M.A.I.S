import { describe, it, expect, beforeEach } from 'vitest';
import { CalcHistory } from '../CalcHistory';

describe('CalcHistory', () => {
  let history: CalcHistory;

  beforeEach(() => {
    history = new CalcHistory();
  });

  describe('add', () => {
    it('should add an entry to history', () => {
      history.add('2 + 3', 5);
      expect(history.getSize()).toBe(1);
    });

    it('should unshift new entries to the front', () => {
      history.add('2 + 3', 5);
      history.add('4 * 5', 20);
      const latest = history.getLatest();
      expect(latest?.expression).toBe('4 * 5');
      expect(latest?.result).toBe(20);
    });

    it('should add timestamp to entry', () => {
      const beforeAdd = Date.now();
      history.add('2 + 3', 5);
      const afterAdd = Date.now();
      const entry = history.getLatest();
      expect(entry?.timestamp).toBeGreaterThanOrEqual(beforeAdd);
      expect(entry?.timestamp).toBeLessThanOrEqual(afterAdd);
    });

    it('should preserve insertion order with multiple additions', () => {
      history.add('1 + 1', 2);
      history.add('2 + 2', 4);
      history.add('3 + 3', 6);
      const entries = history.getHistory();
      expect(entries[0].expression).toBe('3 + 3');
      expect(entries[1].expression).toBe('2 + 2');
      expect(entries[2].expression).toBe('1 + 1');
    });

    it('should handle zero result', () => {
      history.add('5 - 5', 0);
      expect(history.getLatest()?.result).toBe(0);
    });

    it('should handle negative result', () => {
      history.add('2 - 5', -3);
      expect(history.getLatest()?.result).toBe(-3);
    });

    it('should handle decimal result', () => {
      history.add('1 / 3', 0.3333333);
      expect(history.getLatest()?.result).toBeCloseTo(0.3333333, 6);
    });
  });

  describe('max size enforcement', () => {
    it('should maintain max size of 20', () => {
      for (let i = 0; i < 25; i++) {
        history.add(`expr_${i}`, i);
      }
      expect(history.getSize()).toBe(20);
    });

    it('should pop oldest entry when exceeding max size', () => {
      for (let i = 0; i < 22; i++) {
        history.add(`expr_${i}`, i);
      }
      const entries = history.getHistory();
      expect(entries[0].expression).toBe('expr_21');
      expect(entries[19].expression).toBe('expr_2');
    });

    it('should have FIFO behavior at max capacity', () => {
      for (let i = 0; i < 20; i++) {
        history.add(`expr_${i}`, i);
      }
      history.add('new_expr', 999);
      expect(history.getSize()).toBe(20);
      const entries = history.getHistory();
      expect(entries[0].expression).toBe('new_expr');
      expect(entries[19].expression).toBe('expr_1');
    });
  });

  describe('getHistory', () => {
    it('should return copy of history, not reference', () => {
      history.add('2 + 3', 5);
      const copy1 = history.getHistory();
      const copy2 = history.getHistory();
      expect(copy1).not.toBe(copy2);
      expect(copy1).toEqual(copy2);
    });

    it('should return empty array when no history', () => {
      expect(history.getHistory()).toEqual([]);
    });

    it('should not allow mutation of history through returned copy', () => {
      history.add('2 + 3', 5);
      const entries = history.getHistory();
      entries[0] = { expression: 'hacked', result: 999, timestamp: 0 };
      expect(history.getHistory()[0].expression).toBe('2 + 3');
    });
  });

  describe('clear', () => {
    it('should clear all history', () => {
      history.add('2 + 3', 5);
      history.add('4 * 5', 20);
      history.clear();
      expect(history.getSize()).toBe(0);
      expect(history.getHistory()).toEqual([]);
      expect(history.getLatest()).toBeUndefined();
    });

    it('should allow adding after clearing', () => {
      history.add('2 + 3', 5);
      history.clear();
      history.add('10 + 10', 20);
      expect(history.getSize()).toBe(1);
      expect(history.getLatest()?.expression).toBe('10 + 10');
    });

    it('should be safe on empty history', () => {
      expect(() => history.clear()).not.toThrow();
      expect(history.getSize()).toBe(0);
    });
  });

  describe('getLatest', () => {
    it('should return undefined when history is empty', () => {
      expect(history.getLatest()).toBeUndefined();
    });

    it('should return most recently added entry', () => {
      history.add('2 + 3', 5);
      history.add('4 * 5', 20);
      history.add('10 / 2', 5);
      expect(history.getLatest()?.expression).toBe('10 / 2');
      expect(history.getLatest()?.result).toBe(5);
    });
  });

  describe('getSize', () => {
    it('should return 0 for empty history', () => {
      expect(history.getSize()).toBe(0);
    });

    it('should return correct size after adding entries', () => {
      history.add('2 + 3', 5);
      expect(history.getSize()).toBe(1);
      history.add('4 * 5', 20);
      expect(history.getSize()).toBe(2);
    });

    it('should cap at max size of 20', () => {
      for (let i = 0; i < 50; i++) {
        history.add(`expr_${i}`, i);
      }
      expect(history.getSize()).toBe(20);
    });
  });

  describe('edge cases', () => {
    it('should allow duplicate expressions with different results', () => {
      history.add('x', 10);
      history.add('x', 20);
      expect(history.getSize()).toBe(2);
      expect(history.getLatest()?.result).toBe(20);
    });

    it('should handle very long expression strings', () => {
      const longExpr = '1 + 2 + 3 + 4 + 5 + 6 + 7 + 8 + 9 + 10'.repeat(10);
      history.add(longExpr, 550);
      expect(history.getLatest()?.expression).toBe(longExpr);
    });

    it('should handle floating point precision', () => {
      const value = 0.1 + 0.2;
      history.add('0.1 + 0.2', value);
      expect(history.getLatest()?.result).toBeCloseTo(value, 10);
    });
  });
});
