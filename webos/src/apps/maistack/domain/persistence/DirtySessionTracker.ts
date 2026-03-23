// DirtySessionTracker: tracks sessions with unsaved messages or metadata.
// Pure TypeScript — no framework deps (hexagonal domain layer).

export type DirtyEntryType = 'message' | 'meta';

export interface DirtyEntry {
  sessionId: string;
  type: DirtyEntryType;
  payload: unknown;
  failedAt: number;
}

/**
 * Tracks sessions that have unsaved state after persistence failures.
 * Used to surface warnings to the user and enable future retry on next interaction.
 */
export class DirtySessionTracker {
  private entries: Map<string, DirtyEntry[]> = new Map();

  markDirty(sessionId: string, type: DirtyEntryType, payload: unknown): void {
    const existing = this.entries.get(sessionId) ?? [];
    existing.push({ sessionId, type, payload, failedAt: Date.now() });
    this.entries.set(sessionId, existing);
  }

  clearDirty(sessionId: string, type?: DirtyEntryType): void {
    if (!type) {
      this.entries.delete(sessionId);
      return;
    }
    const existing = this.entries.get(sessionId) ?? [];
    const filtered = existing.filter((e) => e.type !== type);
    if (filtered.length === 0) {
      this.entries.delete(sessionId);
    } else {
      this.entries.set(sessionId, filtered);
    }
  }

  getDirtyEntries(): DirtyEntry[] {
    return Array.from(this.entries.values()).flat();
  }

  hasDirtyEntries(): boolean {
    return this.entries.size > 0;
  }
}
