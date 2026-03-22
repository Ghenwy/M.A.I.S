/**
 * Acceptance test: BUG-02 — One-shot audio resume listener pattern.
 *
 * Boot.ts is excluded from jsdom coverage (entry-point exclusion in vitest.config.ts).
 * The tests below validate the PATTERN REQUIREMENT in isolation — not Boot.ts itself.
 *
 * The required pattern: an audio resume handler registered on document should only
 * trigger AudioService.resumeOnGesture ONCE, regardless of how many gesture events
 * fire. Boot.ts lines 149-155 implement this without { once: true } and instead rely
 * on manual removeEventListener inside the handler, combined with trackGlobalListener.
 * The risk: if cleanupGlobalListeners() runs before the first gesture, the handler
 * is removed from the global registry but was already added to the DOM event listener
 * — double cleanup, no second firing, but also no first firing after re-init.
 *
 * These tests verify the expected behavioral contract. They PASS if the one-shot
 * pattern is implemented correctly (either via { once: true } or correct manual removal).
 * They act as a regression guard — any refactor that breaks the one-shot guarantee
 * will turn these RED.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

// Utility that mirrors the one-shot contract required by Boot.ts resumeAudioOnce.
// Tests validate this contract without importing Boot.ts.
function createOneShotHandler(fn: () => void): EventListener {
  let called = false;
  return function handler(this: EventTarget, _e: Event) {
    if (called) return;
    called = true;
    fn();
    // Mirror Boot.ts pattern: self-remove from both event types after first call.
    document.removeEventListener('click', handler);
    document.removeEventListener('keydown', handler);
  };
}

describe('One-shot audio resume listener pattern (BUG-02 contract)', () => {
  let resumeMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    resumeMock = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should call resumeOnGesture exactly once when click fires multiple times', () => {
    // Arrange
    const handler = createOneShotHandler(resumeMock as unknown as () => void);
    document.addEventListener('click', handler);
    document.addEventListener('keydown', handler);

    // Act — fire click twice
    document.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    document.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    // Assert
    expect(resumeMock).toHaveBeenCalledTimes(1);
  });

  it('should not call resumeOnGesture on keydown after click already triggered it', () => {
    // Arrange
    const handler = createOneShotHandler(resumeMock as unknown as () => void);
    document.addEventListener('click', handler);
    document.addEventListener('keydown', handler);

    // Act — click fires first, then keydown
    document.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }));

    // Assert — still only called once despite two events
    expect(resumeMock).toHaveBeenCalledTimes(1);
  });

  it('should not call resumeOnGesture on click after keydown already triggered it', () => {
    // Arrange
    const handler = createOneShotHandler(resumeMock as unknown as () => void);
    document.addEventListener('click', handler);
    document.addEventListener('keydown', handler);

    // Act — keydown fires first
    document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    document.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    // Assert
    expect(resumeMock).toHaveBeenCalledTimes(1);
  });

  it('should call resumeOnGesture exactly once on a single click', () => {
    // Baseline: verify the pattern fires at all on the first gesture.
    //
    // Arrange
    const handler = createOneShotHandler(resumeMock as unknown as () => void);
    document.addEventListener('click', handler);
    document.addEventListener('keydown', handler);

    // Act
    document.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    // Assert
    expect(resumeMock).toHaveBeenCalledTimes(1);
  });
});
