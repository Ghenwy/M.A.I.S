import { describe, it, expect, beforeEach } from 'vitest';
import { CalcHistory, HistoryEntry } from '../CalcHistory';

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

    it('should create valid HistoryEntry object', () => {
      history.add('10 / 2', 5);
      const entry = history.getLatest();
      expect(entry).toBeDefined();
      expect(entry?.expression).toBe('10 / 2');
      expect(entry?.result).toBe(5);
      expect(typeof entry?.timestamp).toBe('number');
    });

    it('should preserve order with multiple additions', () => {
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

    it('should handle large numbers', () => {
      history.add('999 * 999', 998001);
      expect(history.getLatest()?.result).toBe(998001);
    });

    it('should handle empty expression string', () => {
      history.add('', 0);
      expect(history.getLatest()?.expression).toBe('');
      expect(history.getSize()).toBe(1);
    });

    it('should handle complex expression strings', () => {
      const expr = 'sqrt(4) + 2 * (3 - 1)';
      history.add(expr, 6);
      expect(history.getLatest()?.expression).toBe(expr);
    });
  });

  describe('add - max size enforcement', () => {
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

    it('should maintain correct order after popping', () => {
      for (let i = 0; i < 25; i++) {
        history.add(`expr_${i}`, i);
      }
      const entries = history.getHistory();
      for (let i = 0; i < 20; i++) {
        expect(entries[i].expression).toBe(`expr_${24 - i}`);
      }
    });

    it('should have FIFO behavior at max capacity', () => {
      for (let i = 0; i < 20; i++) {
        history.add(`expr_${i}`, i);
      }
      expect(history.getSize()).toBe(20);
      history.add('new_expr', 999);
      expect(history.getSize()).toBe(20);
      const entries = history.getHistory();
      expect(entries[0].expression).toBe('new_expr');
      expect(entries[19].expression).toBe('expr_1');
    });

    it('should never exceed max size of 20', () => {
      for (let i = 0; i < 100; i++) {
        history.add(`expr_${i}`, i);
      }
      expect(history.getSize()).toBe(20);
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
      const entries = history.getHistory();
      expect(Array.isArray(entries)).toBe(true);
      expect(entries.length).toBe(0);
    });

    it('should return all entries in order', () => {
      history.add('1 + 1', 2);
      history.add('2 + 2', 4);
      history.add('3 + 3', 6);
      const entries = history.getHistory();
      expect(entries.length).toBe(3);
      expect(entries[0].expression).toBe('3 + 3');
      expect(entries[1].expression).toBe('2 + 2');
      expect(entries[2].expression).toBe('1 + 1');
    });

    it('should return HistoryEntry objects with correct properties', () => {
      history.add('5 * 2', 10);
      const entries = history.getHistory();
      const entry = entries[0];
      expect(entry).toHaveProperty('expression');
      expect(entry).toHaveProperty('result');
      expect(entry).toHaveProperty('timestamp');
    });

    it('should not allow mutation of history through returned copy', () => {
      history.add('2 + 3', 5);
      const entries = history.getHistory();
      entries[0] = { expression: 'hacked', result: 999, timestamp: 0 };
      const realEntries = history.getHistory();
      expect(realEntries[0].expression).toBe('2 + 3');
      expect(realEntries[0].result).toBe(5);
    });

    it('should return entries in most recent first order', () => {
      for (let i = 0; i < 5; i++) {
        history.add(`expr_${i}`, i);
      }
      const entries = history.getHistory();
      for (let i = 0; i < 5; i++) {
        expect(entries[i].expression).toBe(`expr_${4 - i}`);
      }
    });
  });

  describe('clear', () => {
    it('should clear all history', () => {
      history.add('2 + 3', 5);
      history.add('4 * 5', 20);
      history.clear();
      expect(history.getSize()).toBe(0);
    });

    it('should result in empty getHistory()', () => {
      history.add('2 + 3', 5);
      history.clear();
      expect(history.getHistory()).toEqual([]);
    });

    it('should make getLatest() return undefined after clear', () => {
      history.add('2 + 3', 5);
      history.clear();
      expect(history.getLatest()).toBeUndefined();
    });

    it('should allow adding after clearing', () => {
      history.add('2 + 3', 5);
      history.clear();
      history.add('10 + 10', 20);
      expect(history.getSize()).toBe(1);
      expect(history.getLatest()?.expression).toBe('10 + 10');
    });

    it('should be idempotent (clear multiple times)', () => {
      history.add('2 + 3', 5);
      history.clear();
      history.clear();
      history.clear();
      expect(history.getSize()).toBe(0);
    });

    it('should clear on empty history without error', () => {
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
      expect(history.getLatest()?.expression).toBe('2 + 3');
    });

    it('should return most recent after multiple additions', () => {
      history.add('2 + 3', 5);
      history.add('4 * 5', 20);
      history.add('10 / 2', 5);
      expect(history.getLatest()?.expression).toBe('10 / 2');
      expect(history.getLatest()?.result).toBe(5);
    });

    it('should return undefined after clear', () => {
      history.add('2 + 3', 5);
      history.clear();
      expect(history.getLatest()).toBeUndefined();
    });

    it('should update after adding new entry', () => {
      history.add('2 + 3', 5);
      const first = history.getLatest();
      history.add('4 + 4', 8);
      const second = history.getLatest();
      expect(first?.expression).toBe('2 + 3');
      expect(second?.expression).toBe('4 + 4');
    });

    it('should have valid timestamp', () => {
      history.add('2 + 3', 5);
      const latest = history.getLatest();
      expect(latest?.timestamp).toBeLessThanOrEqual(Date.now());
      expect(latest?.timestamp).toBeGreaterThan(0);
    });

    it('should return entry object with all properties', () => {
      history.add('2 + 3', 5);
      const latest = history.getLatest();
      expect(latest?.expression).toBeDefined();
      expect(latest?.result).toBeDefined();
      expect(latest?.timestamp).toBeDefined();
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
      history.add('10 / 2', 5);
      expect(history.getSize()).toBe(3);
    });

    it('should return 0 after clear', () => {
      history.add('2 + 3', 5);
      history.add('4 * 5', 20);
      history.clear();
      expect(history.getSize()).toBe(0);
    });

    it('should not exceed max size of 20', () => {
      for (let i = 0; i < 50; i++) {
        history.add(`expr_${i}`, i);
      }
      expect(history.getSize()).toEqual(20);
    });

    it('should increment correctly for multiple additions', () => {
      for (let i = 0; i < 10; i++) {
        history.add(`expr_${i}`, i);
        expect(history.getSize()).toBe(i + 1);
      }
    });

    it('should remain constant at 20 when adding beyond max', () => {
      for (let i = 0; i < 25; i++) {
        history.add(`expr_${i}`, i);
      }
      expect(history.getSize()).toBe(20);
      history.add('another', 999);
      expect(history.getSize()).toBe(20);
    });

    it('should match length of getHistory()', () => {
      for (let i = 0; i < 5; i++) {
        history.add(`expr_${i}`, i);
      }
      expect(history.getSize()).toBe(history.getHistory().length);
    });
  });

  describe('integration scenarios', () => {
    it('should handle typical usage workflow', () => {
      history.add('2 + 3', 5);
      expect(history.getLatest()?.result).toBe(5);
      expect(history.getSize()).toBe(1);

      history.add('4 * 5', 20);
      expect(history.getLatest()?.result).toBe(20);
      expect(history.getSize()).toBe(2);

      const all = history.getHistory();
      expect(all.length).toBe(2);
      expect(all[0].expression).toBe('4 * 5');
    });

    it('should maintain history correctly through multiple operations', () => {
      history.add('1 + 1', 2);
      history.add('2 + 2', 4);
      history.add('3 + 3', 6);
      history.add('4 + 4', 8);
      history.add('5 + 5', 10);

      expect(history.getSize()).toBe(5);
      expect(history.getLatest()?.expression).toBe('5 + 5');

      const entries = history.getHistory();
      expect(entries[0].expression).toBe('5 + 5');
      expect(entries[4].expression).toBe('1 + 1');
    });

    it('should handle clear and rebuild scenario', () => {
      history.add('2 + 3', 5);
      history.add('4 * 5', 20);
      history.clear();

      expect(history.getSize()).toBe(0);
      expect(history.getLatest()).toBeUndefined();

      history.add('new_expr', 100);
      expect(history.getSize()).toBe(1);
      expect(history.getLatest()?.expression).toBe('new_expr');
    });

    it('should handle rapid additions at max capacity', () => {
      for (let i = 0; i < 20; i++) {
        history.add(`expr_${i}`, i);
      }
      expect(history.getSize()).toBe(20);

      for (let i = 20; i < 30; i++) {
        history.add(`expr_${i}`, i);
      }
      expect(history.getSize()).toBe(20);

      const latest = history.getLatest();
      expect(latest?.expression).toBe('expr_29');
    });

    it('should preserve timestamps in correct order', () => {
      history.add('expr_1', 1);
      const timestamp1 = history.getLatest()?.timestamp || 0;

      history.add('expr_2', 2);
      const timestamp2 = history.getLatest()?.timestamp || 0;

      expect(timestamp2).toBeGreaterThanOrEqual(timestamp1);
    });
  });

  describe('edge cases', () => {
    it('should handle entries with same expression and result', () => {
      history.add('2 + 3', 5);
      history.add('2 + 3', 5);
      expect(history.getSize()).toBe(2);
      const entries = history.getHistory();
      expect(entries[0].expression).toBe('2 + 3');
      expect(entries[1].expression).toBe('2 + 3');
    });

    it('should handle entries with same expression but different results', () => {
      history.add('x', 10);
      history.add('x', 20);
      expect(history.getSize()).toBe(2);
      expect(history.getLatest()?.result).toBe(20);
    });

    it('should handle very large numbers', () => {
      history.add('large_calc', 999999999999);
      expect(history.getLatest()?.result).toBe(999999999999);
    });

    it('should handle negative numbers', () => {
      history.add('2 - 5', -3);
      expect(history.getLatest()?.result).toBe(-3);
    });

    it('should handle floating point precision', () => {
      const value = 0.1 + 0.2;
      history.add('0.1 + 0.2', value);
      expect(history.getLatest()?.result).toBeCloseTo(value, 10);
    });

    it('should handle special characters in expression', () => {
      const expr = 'sin(45) + (2^3)';
      history.add(expr, 10);
      expect(history.getLatest()?.expression).toBe(expr);
    });

    it('should handle very long expression strings', () => {
      const longExpr = '1 + 2 + 3 + 4 + 5 + 6 + 7 + 8 + 9 + 10'.repeat(10);
      history.add(longExpr, 550);
      expect(history.getLatest()?.expression).toBe(longExpr);
    });
  });
});
