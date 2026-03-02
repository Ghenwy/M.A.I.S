import type { EventBus, NotificationEvent } from '../ipc/types';

export interface ToastEntry extends NotificationEvent {
  createdAt: number;
}

type Listener = (toasts: ToastEntry[]) => void;

const MAX_VISIBLE = 5;
const DEFAULT_DURATION_MS = 3000;

class NotificationServiceImpl {
  private queue: ToastEntry[] = [];
  private listeners: Set<Listener> = new Set();
  private timers: Map<string, ReturnType<typeof setTimeout>> = new Map();
  private bus: EventBus | null = null;

  init(bus: EventBus): void {
    this.bus = bus;
    bus.on('notification:show', (evt) => this.show(evt));
    bus.on('notification:dismiss', ({ id }) => this.dismiss(id));
  }

  show(opts: NotificationEvent): void {
    // Remove duplicate id if present
    this.queue = this.queue.filter((t) => t.id !== opts.id);

    const entry: ToastEntry = {
      ...opts,
      duration: opts.duration ?? DEFAULT_DURATION_MS,
      createdAt: Date.now(),
    };

    this.queue = [entry, ...this.queue].slice(0, MAX_VISIBLE);
    this.notify();

    if (entry.duration != null && entry.duration > 0) {
      const timer = setTimeout(() => this.dismiss(entry.id), entry.duration);
      this.timers.set(entry.id, timer);
    }

    this.bus?.emit('notification:show', opts);
  }

  dismiss(id: string): void {
    const timer = this.timers.get(id);
    if (timer) {
      clearTimeout(timer);
      this.timers.delete(id);
    }
    this.queue = this.queue.filter((t) => t.id !== id);
    this.notify();
    this.bus?.emit('notification:dismiss', { id });
  }

  getAll(): ToastEntry[] {
    return this.queue;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.queue);
    return () => this.listeners.delete(listener);
  }

  private notify(): void {
    const snapshot = [...this.queue];
    this.listeners.forEach((l) => l(snapshot));
  }
}

export const NotificationService = new NotificationServiceImpl();
