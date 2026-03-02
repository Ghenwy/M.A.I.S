export interface SnapZone {
  name: 'left-half' | 'right-half' | 'maximize' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  x: number;
  y: number;
  width: number;
  height: number;
}

export class SnapZoneManager {
  private previewEl: HTMLElement | null = null;
  private static instance: SnapZoneManager | null = null;

  private constructor() {}

  static getInstance(): SnapZoneManager {
    if (!SnapZoneManager.instance) {
      SnapZoneManager.instance = new SnapZoneManager();
    }
    return SnapZoneManager.instance;
  }

  checkSnap(
    cursorX: number,
    cursorY: number,
    containerWidth: number,
    containerHeight: number,
    snapThreshold: number = 16,
    panelHeight: number = 30,
    dockHeight: number = 80,
  ): SnapZone | null {
    const offsetX = cursorX;
    const offsetY = cursorY;

    // Effective work area (excluding panel at top and dock at bottom)
    const workY = panelHeight;
    const workHeight = containerHeight - panelHeight - dockHeight;

    // Check corners first (both within threshold)
    if (offsetX < snapThreshold && offsetY < snapThreshold + panelHeight) {
      return this.getZoneBounds('top-left', containerWidth, containerHeight, panelHeight, dockHeight);
    }
    if (offsetX > containerWidth - snapThreshold && offsetY < snapThreshold + panelHeight) {
      return this.getZoneBounds('top-right', containerWidth, containerHeight, panelHeight, dockHeight);
    }
    if (offsetX < snapThreshold && offsetY > containerHeight - snapThreshold - dockHeight) {
      return this.getZoneBounds('bottom-left', containerWidth, containerHeight, panelHeight, dockHeight);
    }
    if (offsetX > containerWidth - snapThreshold && offsetY > containerHeight - snapThreshold - dockHeight) {
      return this.getZoneBounds('bottom-right', containerWidth, containerHeight, panelHeight, dockHeight);
    }

    // Check edges
    if (offsetX < snapThreshold) {
      return this.getZoneBounds('left-half', containerWidth, containerHeight, panelHeight, dockHeight);
    }
    if (offsetX > containerWidth - snapThreshold) {
      return this.getZoneBounds('right-half', containerWidth, containerHeight, panelHeight, dockHeight);
    }
    if (offsetY < snapThreshold + panelHeight) {
      return this.getZoneBounds('maximize', containerWidth, containerHeight, panelHeight, dockHeight);
    }

    return null;
  }

  getZoneBounds(
    zone: SnapZone['name'],
    containerWidth: number,
    containerHeight: number,
    panelHeight: number = 30,
    dockHeight: number = 80,
  ): SnapZone {
    const workHeight = containerHeight - panelHeight - dockHeight;
    const halfWidth = containerWidth / 2;
    const quarterWidth = containerWidth / 2;
    const quarterHeight = workHeight / 2;

    switch (zone) {
      case 'left-half':
        return {
          name: 'left-half',
          x: 0,
          y: panelHeight,
          width: halfWidth,
          height: workHeight,
        };
      case 'right-half':
        return {
          name: 'right-half',
          x: halfWidth,
          y: panelHeight,
          width: halfWidth,
          height: workHeight,
        };
      case 'maximize':
        return {
          name: 'maximize',
          x: 0,
          y: panelHeight,
          width: containerWidth,
          height: workHeight,
        };
      case 'top-left':
        return {
          name: 'top-left',
          x: 0,
          y: panelHeight,
          width: quarterWidth,
          height: quarterHeight,
        };
      case 'top-right':
        return {
          name: 'top-right',
          x: quarterWidth,
          y: panelHeight,
          width: quarterWidth,
          height: quarterHeight,
        };
      case 'bottom-left':
        return {
          name: 'bottom-left',
          x: 0,
          y: panelHeight + quarterHeight,
          width: quarterWidth,
          height: quarterHeight,
        };
      case 'bottom-right':
        return {
          name: 'bottom-right',
          x: quarterWidth,
          y: panelHeight + quarterHeight,
          width: quarterWidth,
          height: quarterHeight,
        };
    }
  }

  showPreview(zone: SnapZone, container: HTMLElement): void {
    this.hidePreview();

    this.previewEl = document.createElement('div');
    this.previewEl.className = 'os-snap-preview';
    this.previewEl.style.cssText = [
      'position: absolute',
      `left: ${zone.x}px`,
      `top: ${zone.y}px`,
      `width: ${zone.width}px`,
      `height: ${zone.height}px`,
      'border: 2px dashed var(--os-accent)',
      'background: var(--os-accent-subtle)',
      'opacity: 0.5',
      'pointer-events: none',
      'z-index: 9998',
      'transition: all var(--os-dur-fast) var(--os-ease-default)',
      'box-sizing: border-box',
    ].join(';');

    container.appendChild(this.previewEl);
  }

  hidePreview(): void {
    if (this.previewEl) {
      this.previewEl.remove();
      this.previewEl = null;
    }
  }
}

export function getSnapZoneManager(): SnapZoneManager {
  return SnapZoneManager.getInstance();
}
