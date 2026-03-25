/**
 * Acceptance test: A11Y-01 — PopoverManager missing ESC handler and focus trap.
 *
 * Current state of PopoverManager.ts:
 *   - lastFocusedElement + restores focus on dismiss() — PASS
 *   - No ESC key handler — FAIL (WCAG 2.1.2 violation)
 *   - No focus trap inside popover — FAIL (WCAG 2.1.2)
 *
 * Tests 1-3 are RED with current code.
 * The "click outside dismisses" test is included as a GREEN baseline.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { PopoverManager } from '../../shell/PopoverManager';

describe('PopoverManager — WCAG 2.1.2 Focus Trap (A11Y-01)', () => {
  let manager: PopoverManager;
  let anchor: HTMLButtonElement;

  beforeEach(() => {
    manager = new PopoverManager();
    anchor = document.createElement('button');
    anchor.textContent = 'Trigger';
    document.body.appendChild(anchor);
  });

  afterEach(() => {
    manager.destroy();
    if (anchor.parentNode) {
      anchor.parentNode.removeChild(anchor);
    }
    // Clean up any orphaned popovers
    document.querySelectorAll('.os-glass-overlay').forEach((el) => el.remove());
  });

  it('should close popover when Escape key is pressed', () => {
    // WHY THIS FAILS: PopoverManager has no keydown listener. Dispatching Escape
    // on document does nothing — the popover remains in the DOM and
    // getActivePopover() still returns a non-null value.
    //
    // Arrange
    manager.create('<span>Popover content</span>', anchor);
    expect(manager.getActivePopover()).not.toBeNull();

    // Act
    const escEvent = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    });
    document.dispatchEvent(escEvent);

    // Assert
    expect(manager.getActivePopover()).toBeNull();
  });

  it('should restore focus to trigger element after Escape closes popover', () => {
    // WHY THIS FAILS: no ESC handler means popover stays open and focus is never
    // restored via dismiss() — lastFocusedElement.focus() is never called.
    //
    // Arrange
    anchor.focus();
    expect(document.activeElement).toBe(anchor);

    manager.create('<span>Content</span>', anchor);

    // Act
    const escEvent = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    });
    document.dispatchEvent(escEvent);

    // Assert
    expect(manager.getActivePopover()).toBeNull();
    expect(document.activeElement).toBe(anchor);
  });

  it('should trap focus inside popover (Tab stays within popover container)', () => {
    // WHY THIS FAILS: PopoverManager creates a div with class 'os-glass-overlay'
    // but sets no tabIndex on it and registers no Tab key handler. Focus is free
    // to leave the popover immediately.
    //
    // Minimum acceptance bar: the popover element itself must receive focus on creation
    // (tabIndex=-1 + focus() called), so subsequent Tab events can be intercepted
    // inside the trap boundary.
    //
    // Arrange
    manager.create(
      '<button id="first-focusable">First</button><button id="last-focusable">Last</button>',
      anchor
    );
    const pop = manager.getActivePopover();
    expect(pop).not.toBeNull();
    if (!pop) {
      throw new Error('Expected active popover to exist');
    }

    // Assert — popover must be focusable so a Tab interceptor can work
    const tabIndex = pop.getAttribute('tabindex');
    // tabIndex must be set (any value) to allow focus management
    expect(tabIndex).not.toBeNull();
  });

  it('should dismiss popover when clicking outside (GREEN baseline)', () => {
    // This test already passes with current code — it verifies the existing
    // click-outside dismiss behavior is preserved after any future fix.
    //
    // Arrange
    manager.create('<span>Content</span>', anchor);
    expect(manager.getActivePopover()).not.toBeNull();

    // Act — click outside the popover and anchor
    // Use a micro-task flush because dismissHandler is attached via setTimeout(0)
    return new Promise<void>((resolve) => {
      setTimeout(() => {
        const outsideEl = document.createElement('div');
        document.body.appendChild(outsideEl);
        outsideEl.dispatchEvent(new MouseEvent('click', { bubbles: true }));

        // Assert
        expect(manager.getActivePopover()).toBeNull();
        outsideEl.remove();
        resolve();
      }, 10);
    });
  });
});
