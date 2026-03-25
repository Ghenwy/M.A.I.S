import { describe, it, expect, beforeEach } from 'vitest';
import { UndoManager } from '../UndoManager';
import type { UndoEntry } from '../UndoManager';

function expectUndoEntry(entry: UndoEntry | null): UndoEntry {
  expect(entry).not.toBeNull();
  return entry as UndoEntry;
}

describe('UndoManager', () => {
  let manager: UndoManager;

  beforeEach(() => {
    manager = new UndoManager();
  });

  describe('push()', () => {
    it('should store a single entry and advance currentIndex to 0', () => {
      manager.push('hello', 5);
      expect(manager.canUndo()).toBe(false); // index=0, not > 0
      expect(manager.canRedo()).toBe(false);
    });

    it('should store consecutive entries and advance index', () => {
      manager.push('a', 1);
      manager.push('ab', 2);
      manager.push('abc', 3);
      expect(manager.canUndo()).toBe(true);
      expect(manager.canRedo()).toBe(false);
    });

    it('should truncate redo path when pushing after undo', () => {
      manager.push('state0', 0);
      manager.push('state1', 1);
      manager.push('state2', 2);
      manager.undo(); // index -> 1
      manager.push('state-new', 99); // discards state2
      expect(manager.canRedo()).toBe(false);
    });

    it('should preserve timestamp on each entry', () => {
      const before = Date.now();
      manager.push('text', 0);
      manager.undo(); // get entry
      // re-push to read via redo
      manager.push('text', 0);
      // timestamp is set at push time — just verify it is a number >= before
      manager.undo();
      manager.undo();
      // at index 0 should have a timestamp
      // Since canUndo at index 0 returns false, verify via push log approach
      // We verify indirectly: redo returns entry with numeric timestamp
      manager.push('t', 0);
      manager.push('tx', 1);
      const entry = expectUndoEntry(manager.undo());
      expect(typeof entry.timestamp).toBe('number');
      expect(entry.timestamp).toBeGreaterThanOrEqual(before);
    });
  });

  describe('undo()', () => {
    it('should return null when stack has only one entry (bottom of stack)', () => {
      manager.push('text', 0);
      expect(manager.undo()).toBeNull();
    });

    it('should return null on empty stack', () => {
      expect(manager.undo()).toBeNull();
    });

    it('should return the previous entry on undo', () => {
      manager.push('state0', 0);
      manager.push('state1', 1);
      const entry = expectUndoEntry(manager.undo());
      expect(entry.text).toBe('state0');
      expect(entry.cursorPos).toBe(0);
    });

    it('should decrement index on each undo', () => {
      manager.push('s0', 0);
      manager.push('s1', 1);
      manager.push('s2', 2);
      const firstEntry = expectUndoEntry(manager.undo());
      const secondEntry = expectUndoEntry(manager.undo());
      expect(firstEntry.text).toBe('s1');
      expect(secondEntry.text).toBe('s0');
      expect(manager.undo()).toBeNull(); // at bottom
    });
  });

  describe('redo()', () => {
    it('should return null when no redo entries', () => {
      manager.push('text', 0);
      expect(manager.redo()).toBeNull();
    });

    it('should return null on empty stack', () => {
      expect(manager.redo()).toBeNull();
    });

    it('should return the next entry after undo', () => {
      manager.push('s0', 0);
      manager.push('s1', 1);
      manager.undo();
      const entry = expectUndoEntry(manager.redo());
      expect(entry.text).toBe('s1');
      expect(entry.cursorPos).toBe(1);
    });

    it('should allow undo/redo/undo cycle correctly', () => {
      manager.push('a', 1);
      manager.push('ab', 2);
      manager.push('abc', 3);

      expect(expectUndoEntry(manager.undo()).text).toBe('ab');  // index -> 1
      expect(expectUndoEntry(manager.undo()).text).toBe('a');   // index -> 0
      expect(expectUndoEntry(manager.redo()).text).toBe('ab');  // index -> 1
      expect(expectUndoEntry(manager.redo()).text).toBe('abc'); // index -> 2
      expect(manager.redo()).toBeNull(); // at top
    });
  });

  describe('redo path discarded after new push', () => {
    it('should discard all redo entries when pushing mid-stack', () => {
      manager.push('v0', 0);
      manager.push('v1', 1);
      manager.push('v2', 2);
      manager.undo(); // index=1
      manager.undo(); // index=0
      manager.push('branch', 99);
      expect(manager.canRedo()).toBe(false);
      const entry = expectUndoEntry(manager.undo());
      expect(entry.text).toBe('v0');
    });

    it('should not be able to redo v2 after branching from v1', () => {
      manager.push('v0', 0);
      manager.push('v1', 1);
      manager.push('v2', 2);
      manager.undo(); // back to v1
      manager.push('branch', 5);
      // v2 is gone
      expect(manager.redo()).toBeNull();
    });
  });

  describe('canUndo() / canRedo()', () => {
    it('canUndo() false when empty', () => {
      expect(manager.canUndo()).toBe(false);
    });

    it('canUndo() false at index 0 (single entry)', () => {
      manager.push('x', 0);
      expect(manager.canUndo()).toBe(false);
    });

    it('canUndo() true when index > 0', () => {
      manager.push('x', 0);
      manager.push('y', 1);
      expect(manager.canUndo()).toBe(true);
    });

    it('canRedo() false when empty', () => {
      expect(manager.canRedo()).toBe(false);
    });

    it('canRedo() false at top of stack', () => {
      manager.push('x', 0);
      expect(manager.canRedo()).toBe(false);
    });

    it('canRedo() true after undo', () => {
      manager.push('x', 0);
      manager.push('y', 1);
      manager.undo();
      expect(manager.canRedo()).toBe(true);
    });

    it('canRedo() false after redo reaches top', () => {
      manager.push('x', 0);
      manager.push('y', 1);
      manager.undo();
      manager.redo();
      expect(manager.canRedo()).toBe(false);
    });
  });

  describe('max size eviction (100 entries)', () => {
    it('should evict oldest entry when 101st is pushed', () => {
      // Push 100 entries: index ends at 99
      for (let i = 0; i < 100; i++) {
        manager.push(`state${i}`, i);
      }
      expect(manager.canUndo()).toBe(true);

      // Push 101st: stack shifts, oldest evicted
      manager.push('state100', 100);

      // Undo all the way to bottom and verify first entry is state1
      let bottom: ReturnType<typeof manager.undo> = null;
      let count = 0;
      while (manager.canUndo()) {
        bottom = manager.undo();
        count++;
      }
      const bottomEntry = expectUndoEntry(bottom);
      expect(bottomEntry.text).toBe('state1');
    });

    it('should keep currentIndex stable relative to stack after eviction', () => {
      for (let i = 0; i < 101; i++) {
        manager.push(`s${i}`, i);
      }
      // Should still be operable
      expect(manager.canUndo()).toBe(true);
      const entry = manager.undo();
      expect(entry).not.toBeNull();
    });
  });

  describe('clear()', () => {
    it('should empty the stack', () => {
      manager.push('x', 0);
      manager.push('y', 1);
      manager.clear();
      expect(manager.canUndo()).toBe(false);
      expect(manager.canRedo()).toBe(false);
    });

    it('should return null for undo and redo after clear', () => {
      manager.push('x', 0);
      manager.clear();
      expect(manager.undo()).toBeNull();
      expect(manager.redo()).toBeNull();
    });

    it('should allow normal operation after clear', () => {
      manager.push('a', 0);
      manager.push('b', 1);
      manager.clear();
      manager.push('fresh', 0);
      expect(manager.canUndo()).toBe(false);
      expect(manager.canRedo()).toBe(false);
    });
  });
});
