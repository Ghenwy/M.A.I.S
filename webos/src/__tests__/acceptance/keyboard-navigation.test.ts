/**
 * Acceptance test: BUG-01 — KeyboardNavigationService shortcut isolation failure.
 *
 * Root cause: handleKeyDown uses forEach for both the focus-trap shortcut loop
 * (lines 138-145) and the global shortcut loop (lines 150-157).
 * `return true` inside a forEach callback exits only the callback — it does NOT
 * propagate back to handleKeyDown. Result: when a trap shortcut and a global
 * shortcut share the same combo, BOTH handlers fire instead of only the local one.
 *
 * These tests WILL FAIL with current code because forEach never short-circuits.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { KeyboardNavigationService } from '../../services/KeyboardNavigationService';

describe('KeyboardNavigationService — handleKeyDown shortcut isolation (BUG-01)', () => {
  let element: HTMLDivElement;

  beforeEach(() => {
    KeyboardNavigationService.init();
    element = document.createElement('div');
    document.body.appendChild(element);
  });

  afterEach(() => {
    KeyboardNavigationService.destroy();
    if (element.parentNode) {
      element.parentNode.removeChild(element);
    }
  });

  it('should NOT invoke global shortcut when focus-trap shortcut matches the same combo', () => {
    // WHY THIS FAILS: forEach in the trap-shortcut block calls `return true` which
    // only exits the forEach callback. Execution falls through to the global-shortcut
    // forEach which also matches 'enter' and fires globalHandler.
    //
    // Arrange
    const localHandler = vi.fn();
    const globalHandler = vi.fn();

    KeyboardNavigationService.registerShortcut('enter', globalHandler);
    KeyboardNavigationService.setFocusTrap(element, { enter: localHandler });

    // Act
    const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true });
    window.dispatchEvent(event);

    // Assert
    expect(localHandler).toHaveBeenCalledTimes(1);
    expect(globalHandler).not.toHaveBeenCalled();
  });

  it('should handle matched trap shortcut and stop propagation without invoking globals', () => {
    // WHY THIS FAILS: same forEach short-circuit bug. The test verifies strict
    // mutual exclusion — trap scope must prevent global scope from ever running.
    //
    // Arrange
    const localHandler = vi.fn();
    const globalHandler = vi.fn();

    KeyboardNavigationService.registerShortcut('ctrl+s', globalHandler);
    KeyboardNavigationService.setFocusTrap(element, { 'ctrl+s': localHandler });

    // Act
    const event = new KeyboardEvent('keydown', {
      key: 's',
      ctrlKey: true,
      bubbles: true,
    });
    window.dispatchEvent(event);

    // Assert — only local handler, global must be silent
    expect(localHandler).toHaveBeenCalledTimes(1);
    expect(globalHandler).not.toHaveBeenCalled();
  });

  it('should invoke global shortcut when NO focus trap is active', () => {
    // This test should remain GREEN — verifies the happy path still works.
    // No trap is set, so the global handler is the only candidate.
    //
    // Arrange
    const globalHandler = vi.fn();
    KeyboardNavigationService.registerShortcut('ctrl+k', globalHandler);

    // Act
    const event = new KeyboardEvent('keydown', {
      key: 'k',
      ctrlKey: true,
      bubbles: true,
    });
    window.dispatchEvent(event);

    // Assert
    expect(globalHandler).toHaveBeenCalledTimes(1);
  });

  it('should not invoke local handler for a key that only matches a global shortcut', () => {
    // Arrange — trap has 'enter', global has 'ctrl+k'. Fire ctrl+k.
    const localHandler = vi.fn();
    const globalHandler = vi.fn();

    KeyboardNavigationService.registerShortcut('ctrl+k', globalHandler);
    KeyboardNavigationService.setFocusTrap(element, { enter: localHandler });

    // Act
    const event = new KeyboardEvent('keydown', {
      key: 'k',
      ctrlKey: true,
      bubbles: true,
    });
    window.dispatchEvent(event);

    // Assert — global fires, local does not
    expect(globalHandler).toHaveBeenCalledTimes(1);
    expect(localHandler).not.toHaveBeenCalled();
  });
});
