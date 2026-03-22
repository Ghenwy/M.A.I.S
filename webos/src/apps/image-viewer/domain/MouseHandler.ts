/**
 * domain/MouseHandler.ts — Mouse wheel and drag handlers for image viewer
 * Hexagonal architecture: domain layer — pure TypeScript, no framework imports
 */

import type { ImageTransform } from '../ImageTransform';

export function createWheelHandler(
  transform: ImageTransform,
  getContainerRect: () => DOMRect | undefined,
  onUpdate: () => void
): (e: WheelEvent) => void {
  return (e: WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -1 : 1;
      const rect = getContainerRect();
      if (rect) {
        transform.zoom(delta, e.clientX - rect.left, e.clientY - rect.top);
        onUpdate();
      }
    }
  };
}

export function createDragHandler(
  transform: ImageTransform,
  onUpdate: () => void
): (e: MouseEvent) => void {
  return (e: MouseEvent) => {
    if (transform.getTransform().zoom === 1) return;

    let startX = e.clientX;
    let startY = e.clientY;

    const handleDragMove = (moveEvent: MouseEvent) => {
      const deltaX = moveEvent.clientX - startX;
      const deltaY = moveEvent.clientY - startY;
      transform.pan(deltaX, deltaY);
      onUpdate();
      startX = moveEvent.clientX;
      startY = moveEvent.clientY;
    };

    const handleDragEnd = () => {
      document.removeEventListener('mousemove', handleDragMove);
      document.removeEventListener('mouseup', handleDragEnd);
    };

    document.addEventListener('mousemove', handleDragMove);
    document.addEventListener('mouseup', handleDragEnd);
  };
}
