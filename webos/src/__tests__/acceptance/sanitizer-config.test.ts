/**
 * Acceptance test: SEC-01 — SanitizerService missing ARIA/accessibility attributes.
 *
 * Investigation finding: the original SEC-01 claim that 'data-*' glob has no effect
 * is INCORRECT for DOMPurify v3+ — the glob IS recognized and data-* attributes
 * pass through correctly.
 *
 * The ACTUAL gap in SanitizerService.ts:
 *   - HTML_ALLOW_LIST does not include 'role' on any element.
 *   - HTML_ALLOW_LIST does not include 'tabindex' on any element.
 *   - HTML_ALLOW_LIST does not include 'aria-expanded', 'aria-controls',
 *     'aria-hidden', 'aria-selected', 'aria-disabled' etc.
 *
 * Result: sanitizeHtml('<div role="dialog">') strips the role attribute —
 * a WCAG violation that silently breaks screen-reader semantics for popover
 * and modal HTML built by PopoverManager and other callers.
 *
 * Tests 1-3 are RED with current code (role, tabindex stripped).
 * Tests 4-5 are GREEN baselines (data-* and security).
 */

import { describe, it, expect } from 'vitest';
import { sanitizeHtml } from '../../services/SanitizerService';

describe('SanitizerService — ARIA and accessibility attribute handling (SEC-01)', () => {
  it('should preserve role attribute on div elements after sanitization', () => {
    // WHY THIS FAILS: 'role' is NOT in HTML_ALLOW_LIST for any element.
    // DOMPurify strips it silently. Popovers, dialogs, and landmark regions
    // lose their WCAG semantic role when passed through sanitizeHtml().
    //
    // Arrange
    const input = '<div role="dialog" aria-label="Settings">content</div>';

    // Act
    const result = sanitizeHtml(input);

    // Assert
    expect(result).toContain('role="dialog"');
  });

  it('should preserve tabindex attribute after sanitization', () => {
    // WHY THIS FAILS: 'tabindex' is NOT in HTML_ALLOW_LIST.
    // PopoverManager creates focusable overlays — tabindex is required for
    // keyboard navigation (WCAG 2.1.1). Stripping it breaks focus management.
    //
    // Arrange
    const input = '<div tabindex="-1">focusable overlay</div>';

    // Act
    const result = sanitizeHtml(input);

    // Assert
    expect(result).toContain('tabindex="-1"');
  });

  it('should preserve extended aria-* attributes beyond aria-label and aria-pressed', () => {
    // WHY THIS FAILS: only 'aria-label' and 'aria-pressed' are in the allowlist
    // (on button and input only). aria-expanded, aria-controls, aria-selected,
    // aria-hidden, aria-describedby are stripped from all elements including div.
    //
    // Arrange
    const input =
      '<div aria-expanded="true" aria-controls="panel-id" aria-hidden="false">trigger</div>';

    // Act
    const result = sanitizeHtml(input);

    // Assert — all three extended aria attributes must survive
    expect(result).toContain('aria-expanded');
    expect(result).toContain('aria-controls');
    expect(result).toContain('aria-hidden');
  });

  it('should preserve data-app-id attribute after sanitization (GREEN baseline)', () => {
    // data-* glob works correctly in DOMPurify v3+ — this is a GREEN baseline.
    // Regression guard: any fix to the ARIA gap must not break data-* passthrough.
    //
    // Arrange
    const input = '<div data-app-id="terminal">content</div>';

    // Act
    const result = sanitizeHtml(input);

    // Assert
    expect(result).toContain('data-app-id="terminal"');
  });

  it('should strip onclick and script tags even with extended ARIA allowlist (GREEN security guard)', () => {
    // Security regression guard — fixing the ARIA gap must not weaken XSS protection.
    //
    // Arrange
    const input =
      '<div role="dialog" onclick="alert(1)">text</div><script>alert(2)</script>';

    // Act
    const result = sanitizeHtml(input);

    // Assert
    expect(result).not.toContain('onclick');
    expect(result).not.toContain('<script>');
    expect(result).not.toContain('alert(');
  });
});
