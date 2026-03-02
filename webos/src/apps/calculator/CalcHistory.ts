export interface HistoryEntry {
  expression: string;
  result: number;
  timestamp: number;
}

export class CalcHistory {
  private history: HistoryEntry[] = [];
  private maxSize: number = 20;

  add(expression: string, result: number): void {
    this.history.unshift({
      expression,
      result,
      timestamp: Date.now(),
    });

    if (this.history.length > this.maxSize) {
      this.history.pop();
    }
  }

  getHistory(): HistoryEntry[] {
    return [...this.history];
  }

  clear(): void {
    this.history = [];
  }

  getLatest(): HistoryEntry | undefined {
    return this.history[0];
  }

  getSize(): number {
    return this.history.length;
  }
}
