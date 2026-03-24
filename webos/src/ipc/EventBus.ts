import type { EventBus, OSEvents } from './types';

type Handler<T> = (data: T) => void;

export class EventBusImpl implements EventBus {
  private handlers: Map<keyof OSEvents, Set<Handler<unknown>>> = new Map();
  private onceHandlers: Map<keyof OSEvents, Set<Handler<unknown>>> = new Map();

  emit<K extends keyof OSEvents>(event: K, data: OSEvents[K]): void {
    // Regular handlers
    const regularHandlers = this.handlers.get(event);
    if (regularHandlers) {
      regularHandlers.forEach((handler) => {
        try {
          handler(data);
        } catch (error) {
          console.error(`EventBus handler error for event ${String(event)}:`, error);
        }
      });
    }

    // Once handlers (remove after execution)
    const onceHandlerSet = this.onceHandlers.get(event);
    if (onceHandlerSet) {
      const toExecute = Array.from(onceHandlerSet);
      toExecute.forEach((handler) => {
        try {
          handler(data);
        } catch (error) {
          console.error(`EventBus once handler error for event ${String(event)}:`, error);
        }
        onceHandlerSet.delete(handler);
      });

      if (onceHandlerSet.size === 0) {
        this.onceHandlers.delete(event);
      }
    }
  }

  on<K extends keyof OSEvents>(
    event: K,
    handler: (data: OSEvents[K]) => void,
  ): () => void {
    if (!this.handlers.has(event)) {
      this.handlers.set(event, new Set());
    }

    const handlerSet = this.handlers.get(event);
    if (!handlerSet) {
      return () => undefined;
    }
    handlerSet.add(handler as Handler<unknown>);

    // Return unsubscribe function
    return () => {
      handlerSet.delete(handler as Handler<unknown>);
      if (handlerSet.size === 0) {
        this.handlers.delete(event);
      }
    };
  }

  once<K extends keyof OSEvents>(
    event: K,
    handler: (data: OSEvents[K]) => void,
  ): void {
    if (!this.onceHandlers.has(event)) {
      this.onceHandlers.set(event, new Set());
    }

    const onceSet = this.onceHandlers.get(event);
    if (!onceSet) {
      return;
    }
    onceSet.add(handler as Handler<unknown>);
  }
}

export const bus = new EventBusImpl();
