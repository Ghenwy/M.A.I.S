import { Z_LAYERS } from './types';

class ZIndexManagerImpl {
  private current: number = Z_LAYERS.WINDOW;

  getNextZIndex(): number {
    this.current += 1;
    return this.current;
  }

  getLayerBase(layer: keyof typeof Z_LAYERS): number {
    return Z_LAYERS[layer];
  }

  raise(_windowId: string, element: HTMLElement): number {
    const next = this.getNextZIndex();
    element.style.zIndex = String(next);
    return next;
  }

  reset(): void {
    this.current = Z_LAYERS.WINDOW;
  }
}

export const ZIndexManager = new ZIndexManagerImpl();
