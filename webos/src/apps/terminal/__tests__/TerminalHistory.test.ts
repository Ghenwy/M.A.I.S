import { describe, it, expect, beforeEach } from 'vitest';
import TerminalHistory from '../TerminalHistory';

describe('TerminalHistory', () => {
  let history: TerminalHistory;

  beforeEach(() => {
    history = new TerminalHistory();
  });

  describe('add()', () => {
    it('should skip empty string', () => {
      history.add('');
      expect(history.getAll()).toHaveLength(0);
    });

    it('should skip whitespace-only string', () => {
      history.add('   ');
      expect(history.getAll()).toHaveLength(0);
    });

    it('should add a valid command', () => {
      history.add('ls -la');
      expect(history.getAll()).toEqual(['ls -la']);
    });

    it('should deduplicate: removes old entry and pushes to end', () => {
      history.add('ls');
      history.add('pwd');
      history.add('ls');
      expect(history.getAll()).toEqual(['pwd', 'ls']);
    });

    it('should deduplicate exact match only', () => {
      history.add('ls -la');
      history.add('ls');
      expect(history.getAll()).toEqual(['ls -la', 'ls']);
    });

    it('should reset currentIndex to -1 after add', () => {
      history.add('ls');
      history.add('pwd');
      // navigate into history then add
      history.previous();
      history.add('echo hi');
      // after add, navigation starts fresh from end
      expect(history.previous()).toBe('echo hi');
    });

    it('should evict oldest entry when maxSize (100) is exceeded', () => {
      for (let i = 0; i < 100; i++) {
        history.add(`cmd${i}`);
      }
      expect(history.getAll()).toHaveLength(100);
      expect(history.getAll()[0]).toBe('cmd0');

      history.add('cmd100');
      expect(history.getAll()).toHaveLength(100);
      expect(history.getAll()[0]).toBe('cmd1');
      expect(history.getAll()[99]).toBe('cmd100');
    });

    it('should not grow beyond 100 entries even on burst', () => {
      for (let i = 0; i < 120; i++) {
        history.add(`item${i}`);
      }
      expect(history.getAll()).toHaveLength(100);
    });
  });

  describe('previous()', () => {
    it('should return undefined when history is empty', () => {
      expect(history.previous()).toBeUndefined();
    });

    it('should return last entry on first call', () => {
      history.add('a');
      history.add('b');
      history.add('c');
      expect(history.previous()).toBe('c');
    });

    it('should return earlier entries on successive calls', () => {
      history.add('a');
      history.add('b');
      history.add('c');
      expect(history.previous()).toBe('c');
      expect(history.previous()).toBe('b');
      expect(history.previous()).toBe('a');
    });

    it('should stop at index 0 and not go below', () => {
      history.add('a');
      history.add('b');
      history.previous();
      history.previous();
      expect(history.previous()).toBe('a'); // clamped at 0
    });

    it('should return single entry repeatedly when only one command', () => {
      history.add('ls');
      expect(history.previous()).toBe('ls');
      expect(history.previous()).toBe('ls');
    });
  });

  describe('next()', () => {
    it('should return undefined when history is empty', () => {
      expect(history.next()).toBeUndefined();
    });

    it('should return undefined and reset index when at end', () => {
      history.add('a');
      history.add('b');
      history.previous(); // index -> 1 (b)
      history.previous(); // index -> 0 (a)
      history.next();     // index -> 1 (b)
      expect(history.next()).toBeUndefined(); // past end, resets
    });

    it('should return first item and advance when called from index -1 with entries', () => {
      history.add('a');
      history.add('b');
      // index=-1, calling next() enters the branch: currentIndex(0) < length-1(1), increments to 0
      expect(history.next()).toBe('a');
    });

    it('should navigate forward after navigating backward', () => {
      history.add('a');
      history.add('b');
      history.add('c');
      history.previous(); // c
      history.previous(); // b
      expect(history.next()).toBe('c');
    });
  });

  describe('prev/next navigation state machine', () => {
    it('should execute full prev/prev/next/next sequence correctly', () => {
      history.add('cmd1');
      history.add('cmd2');
      history.add('cmd3');

      expect(history.previous()).toBe('cmd3'); // index=2
      expect(history.previous()).toBe('cmd2'); // index=1
      expect(history.next()).toBe('cmd3');     // index=2
      expect(history.next()).toBeUndefined();  // reset, index=-1
    });

    it('should allow new prev cycle after next resets index', () => {
      history.add('x');
      history.add('y');
      history.previous(); // y
      history.next();     // resets
      expect(history.previous()).toBe('y'); // fresh cycle
    });
  });

  describe('getAll()', () => {
    it('should return empty array when no entries', () => {
      expect(history.getAll()).toEqual([]);
    });

    it('should return a copy, not the internal reference', () => {
      history.add('ls');
      const all = history.getAll();
      all.push('injected');
      expect(history.getAll()).toEqual(['ls']);
    });
  });

  describe('clear()', () => {
    it('should empty history', () => {
      history.add('ls');
      history.add('pwd');
      history.clear();
      expect(history.getAll()).toHaveLength(0);
    });

    it('should reset navigation so previous returns undefined', () => {
      history.add('ls');
      history.previous();
      history.clear();
      expect(history.previous()).toBeUndefined();
    });

    it('should reset navigation so next returns undefined', () => {
      history.add('ls');
      history.previous();
      history.clear();
      expect(history.next()).toBeUndefined();
    });
  });
});
