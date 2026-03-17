import { describe, expect, it } from 'vitest';
import { constrainContextMenuPosition } from '../contextMenuPosition';

describe('constrainContextMenuPosition', () => {
  it('keeps a menu inside the lower-right edge of the available space', () => {
    expect(
      constrainContextMenuPosition(
        { x: 980, y: 760 },
        { width: 220, height: 180 },
        { width: 1024, height: 768 },
      ),
    ).toEqual({ x: 796, y: 580 });
  });

  it('preserves the requested position when there is enough room', () => {
    expect(
      constrainContextMenuPosition(
        { x: 140, y: 220 },
        { width: 180, height: 120 },
        { width: 1024, height: 768 },
      ),
    ).toEqual({ x: 140, y: 220 });
  });
});
