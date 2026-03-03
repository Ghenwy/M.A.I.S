/**
 * UndoManager.ts — Text Editor Undo/Redo Stack
 * Max 100 entries, FIFO eviction
 */

export interface UndoEntry {
  text: string;
  cursorPos: number;
  timestamp: number;
}

export class UndoManager {
  private stack: UndoEntry[] = [];
  private currentIndex: number = -1;
  private readonly maxSize: number = 100;

  push(text: string, cursorPos: number): void {
    // Remove any redo entries
    this.stack = this.stack.slice(0, this.currentIndex + 1);

    this.stack.push({
      text,
      cursorPos,
      timestamp: Date.now(),
    });

    // Evict oldest if exceeded max size
    if (this.stack.length > this.maxSize) {
      this.stack.shift();
    } else {
      this.currentIndex++;
    }
  }

  undo(): UndoEntry | null {
    if (this.currentIndex > 0) {
      this.currentIndex--;
      return this.stack[this.currentIndex];
    }
    return null;
  }

  redo(): UndoEntry | null {
    if (this.currentIndex < this.stack.length - 1) {
      this.currentIndex++;
      return this.stack[this.currentIndex];
    }
    return null;
  }

  canUndo(): boolean {
    return this.currentIndex > 0;
  }

  canRedo(): boolean {
    return this.currentIndex < this.stack.length - 1;
  }

  clear(): void {
    this.stack = [];
    this.currentIndex = -1;
  }
}
