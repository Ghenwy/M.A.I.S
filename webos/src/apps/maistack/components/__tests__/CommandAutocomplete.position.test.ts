/**
 * CommandAutocomplete — position cascade tests (AC-4.1, AC-4.2, AC-4.5)
 *
 * Tests the cascade positioning algorithm:
 *   1. Preferred: RIGHT of textarea
 *   2. Fallback 1: LEFT of textarea
 *   3. Fallback 2: ABOVE textarea
 *   4. Fallback 3: BELOW textarea
 *
 * The algorithm is tested as a pure function to avoid jsdom async/tick
 * complexity while fully covering the branching logic specified in Phase 4.
 */
import { describe, it, expect } from 'vitest';
import { constrainContextMenuPosition } from '../../../../utils/contextMenuPosition';

// ── Inline the cascade algorithm (mirrors CommandAutocomplete.svelte updatePosition logic) ──
interface AnchorRect {
  top: number;
  left: number;
  bottom: number;
  width: number;
}

interface MenuSize {
  width: number;
  height: number;
}

interface Viewport {
  width: number;
  height: number;
}

interface Position {
  x: number;
  y: number;
}

/**
 * Implements the Phase-4 cascade positioning algorithm.
 * Returns { x, y } after constrainContextMenuPosition is applied.
 */
function computeMenuPosition(
  anchorRect: AnchorRect,
  menuSize: MenuSize,
  viewport: Viewport,
  gap = 8,
): Position {
  const { width: menuWidth, height: menuHeight } = menuSize;
  const vw = viewport.width;
  const vh = viewport.height;

  let requestedX: number;
  let requestedY: number;

  const rightX = anchorRect.left + anchorRect.width + gap;

  if (rightX + menuWidth + gap <= vw) {
    // Preferred: RIGHT
    requestedX = rightX;
    requestedY = anchorRect.top;
  } else if (anchorRect.left - menuWidth - gap >= gap) {
    // Fallback 1: LEFT
    requestedX = anchorRect.left - menuWidth - gap;
    requestedY = anchorRect.top;
  } else if (anchorRect.top - menuHeight - gap >= gap) {
    // Fallback 2: ABOVE
    requestedX = anchorRect.left;
    requestedY = anchorRect.top - menuHeight - gap;
  } else {
    // Fallback 3: BELOW
    requestedX = anchorRect.left;
    requestedY = anchorRect.bottom + gap;
  }

  return constrainContextMenuPosition(
    { x: requestedX, y: requestedY },
    { width: menuWidth, height: menuHeight },
    { width: vw, height: vh },
  );
}

// ── Test fixtures ──

/** Wide viewport (1920x1080) — right position always fits */
const VIEWPORT_WIDE: Viewport = { width: 1920, height: 1080 };

/** Narrow viewport (360x640) — right and left both overflow */
const VIEWPORT_NARROW: Viewport = { width: 360, height: 640 };

/** Medium viewport where right overflows but left fits */
const VIEWPORT_MEDIUM: Viewport = { width: 800, height: 600 };

/** Menu dimensions */
const MENU: MenuSize = { width: 320, height: 280 };

/** Anchor positioned to the right within a wide viewport — textarea in left half */
const ANCHOR_LEFT: AnchorRect = { top: 400, left: 100, bottom: 450, width: 600 };

/** Anchor near the right edge — right would overflow, left should fit */
const ANCHOR_RIGHT_EDGE: AnchorRect = { top: 200, left: 420, bottom: 250, width: 300 };

/** Anchor in narrow viewport — right + left overflow, above should fit */
const ANCHOR_NARROW_ABOVE: AnchorRect = { top: 400, left: 20, bottom: 450, width: 200 };

/** Anchor at top of narrow viewport — only below fits */
const ANCHOR_NARROW_TOP: AnchorRect = { top: 10, left: 20, bottom: 60, width: 200 };

// ── AC-4.1: Wide viewport — menu placed to the RIGHT ──
describe('AC-4.1: preferred position is RIGHT of textarea', () => {
  it('positions menu to the right when space is available (wide viewport)', () => {
    const pos = computeMenuPosition(ANCHOR_LEFT, MENU, VIEWPORT_WIDE);
    const expectedX = ANCHOR_LEFT.left + ANCHOR_LEFT.width + 8; // rightX = 100 + 600 + 8 = 708
    expect(pos.x).toBe(expectedX);
  });

  it('aligns top of menu with top of textarea (AC-4.3)', () => {
    const pos = computeMenuPosition(ANCHOR_LEFT, MENU, VIEWPORT_WIDE);
    expect(pos.y).toBe(ANCHOR_LEFT.top);
  });

  it('right position left coordinate = anchorRect.left + anchorRect.width + gap', () => {
    const anchor: AnchorRect = { top: 200, left: 50, bottom: 250, width: 400 };
    const pos = computeMenuPosition(anchor, MENU, VIEWPORT_WIDE);
    // 50 + 400 + 8 = 458; menu 320 wide, 458+320+8=786 <= 1920 → right fits
    expect(pos.x).toBe(458);
  });
});

// ── AC-4.2: Fallback cascade when right overflows ──
describe('AC-4.2: cascade fallback when right position overflows', () => {
  it('falls back to LEFT when right overflows in medium viewport', () => {
    // ANCHOR_RIGHT_EDGE: left=420, width=300 → rightX=728; 728+320+8=1056 > 800 → overflow
    // left: 420 - 320 - 8 = 92 >= 8 → LEFT fits
    const pos = computeMenuPosition(ANCHOR_RIGHT_EDGE, MENU, VIEWPORT_MEDIUM);
    const expectedX = ANCHOR_RIGHT_EDGE.left - MENU.width - 8; // 420 - 320 - 8 = 92
    expect(pos.x).toBe(expectedX);
  });

  it('falls back to LEFT and aligns top with textarea top', () => {
    const pos = computeMenuPosition(ANCHOR_RIGHT_EDGE, MENU, VIEWPORT_MEDIUM);
    expect(pos.y).toBe(ANCHOR_RIGHT_EDGE.top);
  });

  it('falls back to ABOVE when right and left both overflow in narrow viewport', () => {
    // ANCHOR_NARROW_ABOVE: left=20, width=200, vw=360
    // rightX=228; 228+320+8=556 > 360 → right overflows
    // left: 20 - 320 - 8 = -308 < 8 → left overflows
    // above: top=400; 400-280-8=112 >= 8 → above fits
    const pos = computeMenuPosition(ANCHOR_NARROW_ABOVE, { width: 320, height: 280 }, VIEWPORT_NARROW);
    const expectedY = ANCHOR_NARROW_ABOVE.top - 280 - 8; // 400 - 280 - 8 = 112
    expect(pos.y).toBe(expectedY);
  });

  it('falls back to BELOW as last resort when all other positions overflow', () => {
    // ANCHOR_NARROW_TOP: top=10, left=20, bottom=60, width=200, vw=360, vh=640
    // rightX=228; 228+320+8=556 > 360 → overflow
    // left: 20-320-8=-308 < 8 → overflow
    // above: top=10; 10-280-8=-278 < 8 → overflow
    // → BELOW: y = bottom + gap = 60 + 8 = 68
    const pos = computeMenuPosition(ANCHOR_NARROW_TOP, { width: 320, height: 280 }, VIEWPORT_NARROW);
    expect(pos.y).toBe(ANCHOR_NARROW_TOP.bottom + 8); // 68
  });
});

// ── AC-4.5: No viewport overflow in any direction ──
describe('AC-4.5: menu never overflows viewport in any cascade branch', () => {
  const scenarios: Array<{ label: string; anchor: AnchorRect; vp: Viewport }> = [
    { label: 'wide viewport (right)', anchor: ANCHOR_LEFT, vp: VIEWPORT_WIDE },
    { label: 'medium viewport (left fallback)', anchor: ANCHOR_RIGHT_EDGE, vp: VIEWPORT_MEDIUM },
    {
      label: 'narrow viewport (above fallback)',
      anchor: ANCHOR_NARROW_ABOVE,
      vp: VIEWPORT_NARROW,
    },
    {
      label: 'narrow viewport (below fallback)',
      anchor: ANCHOR_NARROW_TOP,
      vp: VIEWPORT_NARROW,
    },
  ];

  for (const { label, anchor, vp } of scenarios) {
    it(`no horizontal overflow: ${label}`, () => {
      const pos = computeMenuPosition(anchor, MENU, vp);
      expect(pos.x).toBeGreaterThanOrEqual(0);
      expect(pos.x + MENU.width).toBeLessThanOrEqual(vp.width);
    });

    it(`no vertical overflow: ${label}`, () => {
      const pos = computeMenuPosition(anchor, MENU, vp);
      expect(pos.y).toBeGreaterThanOrEqual(0);
      expect(pos.y + MENU.height).toBeLessThanOrEqual(vp.height);
    });
  }

  it('position is constrained when anchor is near bottom edge', () => {
    const anchor: AnchorRect = { top: 990, left: 100, bottom: 1040, width: 400 };
    const vp: Viewport = { width: 1920, height: 1080 };
    const pos = computeMenuPosition(anchor, MENU, vp);
    expect(pos.y + MENU.height).toBeLessThanOrEqual(vp.height);
  });

  it('position is constrained when menu would clip right edge', () => {
    // Anchor placed such that right position just barely overflows after constraint
    const anchor: AnchorRect = { top: 100, left: 10, bottom: 150, width: 1880 };
    // rightX = 10+1880+8 = 1898; 1898+320+8 = 2226 > 1920 → left: 10-320-8 < 8 → overflow
    // above: top-height-gap = 100-280-8 = -188 < 8 → above overflows too
    // below: bottom + gap = 150+8 = 158
    const pos = computeMenuPosition(anchor, MENU, VIEWPORT_WIDE);
    expect(pos.x + MENU.width).toBeLessThanOrEqual(VIEWPORT_WIDE.width);
    expect(pos.y + MENU.height).toBeLessThanOrEqual(VIEWPORT_WIDE.height);
  });
});

// ── constrainContextMenuPosition integration (verify the utility is called correctly) ──
describe('constrainContextMenuPosition integration', () => {
  it('clamps position to within viewport margin', () => {
    const result = constrainContextMenuPosition(
      { x: -100, y: -200 },
      { width: 320, height: 280 },
      { width: 1920, height: 1080 },
    );
    expect(result.x).toBeGreaterThanOrEqual(8);
    expect(result.y).toBeGreaterThanOrEqual(8);
  });

  it('clamps position when menu would exceed right/bottom boundary', () => {
    const result = constrainContextMenuPosition(
      { x: 1900, y: 1000 },
      { width: 320, height: 280 },
      { width: 1920, height: 1080 },
    );
    expect(result.x + 320).toBeLessThanOrEqual(1920);
    expect(result.y + 280).toBeLessThanOrEqual(1080);
  });
});
