import type { WMState, WindowRecord } from './types';

type StateListener = (state: WMState) => void;

export class StateStoreImpl {
  private state: WMState = {
    windows: new Map(),
    focusedWindowId: null,
    windowOrder: [],
    nextZIndex: 1000,
  };

  private listeners: Set<StateListener> = new Set();

  private notify(): void {
    const snapshot = this.getState();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }

  getState(): WMState {
    return {
      ...this.state,
      windows: new Map(this.state.windows),
      windowOrder: [...this.state.windowOrder],
    };
  }

  getWindow(id: string): WindowRecord | undefined {
    return this.state.windows.get(id);
  }

  setWindow(record: WindowRecord): void {
    const isNew = !this.state.windows.has(record.id);
    this.state.windows.set(record.id, record);
    if (isNew) {
      this.state.windowOrder.push(record.id);
    }
    this.state.nextZIndex = Math.max(this.state.nextZIndex, record.zIndex + 1);
    this.notify();
  }

  removeWindow(id: string): void {
    this.state.windows.delete(id);
    this.state.windowOrder = this.state.windowOrder.filter((wid) => wid !== id);
    if (this.state.focusedWindowId === id) {
      const last = this.state.windowOrder[this.state.windowOrder.length - 1] ?? null;
      this.state.focusedWindowId = last;
    }
    this.notify();
  }

  setFocused(id: string | null): void {
    this.state.focusedWindowId = id;
    if (id !== null) {
      this.state.windowOrder = [
        ...this.state.windowOrder.filter((wid) => wid !== id),
        id,
      ];
    }
    this.notify();
  }

  subscribe(listener: StateListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}

export const StateStore = new StateStoreImpl();
