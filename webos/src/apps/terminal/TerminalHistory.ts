export default class TerminalHistory {
  private history: string[] = [];
  private currentIndex: number = -1;
  private maxSize: number = 100;

  add(command: string): void {
    if (command.trim().length === 0) return;

    // Remove duplicate if it exists
    const idx = this.history.indexOf(command);
    if (idx >= 0) {
      this.history.splice(idx, 1);
    }

    this.history.push(command);

    // Enforce max size
    if (this.history.length > this.maxSize) {
      this.history.shift();
    }

    // Reset index after adding new command
    this.currentIndex = -1;
  }

  previous(): string | undefined {
    if (this.history.length === 0) return undefined;

    if (this.currentIndex < 0) {
      this.currentIndex = this.history.length - 1;
    } else if (this.currentIndex > 0) {
      this.currentIndex--;
    }

    return this.history[this.currentIndex];
  }

  next(): string | undefined {
    if (this.history.length === 0) return undefined;

    if (this.currentIndex < this.history.length - 1) {
      this.currentIndex++;
      return this.history[this.currentIndex];
    } else {
      this.currentIndex = -1;
      return undefined;
    }
  }

  getAll(): string[] {
    return [...this.history];
  }

  clear(): void {
    this.history = [];
    this.currentIndex = -1;
  }
}
