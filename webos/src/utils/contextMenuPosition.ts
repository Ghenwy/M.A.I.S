export interface ContextMenuPosition {
  x: number;
  y: number;
}

export interface ContextMenuSize {
  width: number;
  height: number;
}

export interface ContextMenuBoundary {
  width: number;
  height: number;
}

function clamp(value: number, min: number, max: number): number {
  if (max < min) return min;
  return Math.min(Math.max(value, min), max);
}

export function constrainContextMenuPosition(
  requested: ContextMenuPosition,
  menuSize: ContextMenuSize,
  boundary: ContextMenuBoundary,
  margin = 8,
): ContextMenuPosition {
  const maxX = Math.max(margin, boundary.width - menuSize.width - margin);
  const maxY = Math.max(margin, boundary.height - menuSize.height - margin);

  return {
    x: clamp(requested.x, margin, maxX),
    y: clamp(requested.y, margin, maxY),
  };
}
