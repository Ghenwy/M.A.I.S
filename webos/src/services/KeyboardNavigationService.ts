/**
 * KeyboardNavigationService - Singleton service for focus management
 *
 * Provides:
 * - Focus trap stack for modals/overlays
 * - Keyboard event delegation
 * - Component-scoped keyboard shortcuts
 *
 * WCAG Compliance:
 * - 2.1.2: No keyboard trap (Escape always works)
 * - 2.4.3: Focus order (stack LIFO)
 */

type ShortcutHandler = () => void;
type KeyCombo = string;

interface FocusTrapLayer {
  element: HTMLElement;
  shortcuts: Map<KeyCombo, ShortcutHandler>;
  previousFocus?: HTMLElement;
}

class KeyboardNavigationServiceImpl {
  private static instance: KeyboardNavigationServiceImpl;
  private focusStack: FocusTrapLayer[] = [];
  private globalShortcuts: Map<KeyCombo, ShortcutHandler> = new Map();
  private attached = false;
  private keydownListener?: (e: KeyboardEvent) => void;

  private constructor() {
    // Private constructor for singleton
  }

  static getInstance(): KeyboardNavigationServiceImpl {
    if (!KeyboardNavigationServiceImpl.instance) {
      KeyboardNavigationServiceImpl.instance = new KeyboardNavigationServiceImpl();
    }
    return KeyboardNavigationServiceImpl.instance;
  }

  /**
   * Initialize the service (call once at app startup)
   */
  init(): void {
    if (this.attached) return;
    this.keydownListener = this.handleKeyDown.bind(this);
    window.addEventListener('keydown', this.keydownListener, { capture: true });
    this.attached = true;
  }

  /**
   * Set focus trap on an element (for modals, overlays, etc.)
   * - Stores current focus
   * - Pushes to focus stack (LIFO order)
   * - Returns cleanup function
   */
  setFocusTrap(element: HTMLElement, shortcuts?: Record<KeyCombo, ShortcutHandler>): () => void {
    const activeElement = document.activeElement as HTMLElement;
    const shortcutMap = new Map<KeyCombo, ShortcutHandler>();

    if (shortcuts) {
      Object.entries(shortcuts).forEach(([key, handler]) => {
        shortcutMap.set(key.toLowerCase(), handler);
      });
    }

    const layer: FocusTrapLayer = {
      element,
      shortcuts: shortcutMap,
      previousFocus: activeElement,
    };

    this.focusStack.push(layer);

    // Focus the trapped element
    if (element.getAttribute('tabindex') === null) {
      element.setAttribute('tabindex', '-1');
    }
    element.focus();

    // Return cleanup function
    return () => this.clearFocusTrap(element);
  }

  /**
   * Clear focus trap for an element
   * - Removes from focus stack
   * - Restores previous focus if top of stack
   */
  clearFocusTrap(element: HTMLElement): void {
    const index = this.focusStack.findIndex((layer) => layer.element === element);
    if (index === -1) return;

    const layer = this.focusStack[index];
    this.focusStack.splice(index, 1);

    // If this was the top layer, restore previous focus
    if (index === this.focusStack.length && layer.previousFocus) {
      layer.previousFocus.focus();
    }
  }

  /**
   * Register a global keyboard shortcut (works outside focus traps)
   */
  registerShortcut(key: KeyCombo, handler: ShortcutHandler): void {
    this.globalShortcuts.set(key.toLowerCase(), handler);
  }

  /**
   * Unregister a global keyboard shortcut
   */
  unregisterShortcut(key: KeyCombo): void {
    this.globalShortcuts.delete(key.toLowerCase());
  }

  /**
   * Handle keyboard events with proper delegation
   * Returns true if event was handled
   */
  private handleKeyDown(e: KeyboardEvent): boolean {
    const key = e.key.toLowerCase();

    // ESCAPE: Always closes top-most focus trap (WCAG 2.1.2)
    if (key === 'escape' && this.focusStack.length > 0) {
      const topLayer = this.focusStack[this.focusStack.length - 1];
      this.clearFocusTrap(topLayer.element);
      e.preventDefault();
      e.stopPropagation();
      return true;
    }

    // Check focus trap shortcuts (top layer only)
    if (this.focusStack.length > 0) {
      const topLayer = this.focusStack[this.focusStack.length - 1];
      const combo = this.buildCombo(e);

      for (const [registeredCombo, handler] of topLayer.shortcuts) {
        if (combo === registeredCombo) {
          handler();
          e.preventDefault();
          e.stopPropagation();
          return true;
        }
      }
    }

    // Check global shortcuts
    const combo = this.buildCombo(e);
    for (const [registeredCombo, handler] of this.globalShortcuts) {
      if (combo === registeredCombo) {
        handler();
        e.preventDefault();
        e.stopPropagation();
        return true;
      }
    }

    return false;
  }

  /**
   * Build normalized combo string from keyboard event
   */
  private buildCombo(e: KeyboardEvent): string {
    const parts: string[] = [];

    if (e.ctrlKey || e.metaKey) parts.push('ctrl');
    if (e.altKey) parts.push('alt');
    if (e.shiftKey) parts.push('shift');

    let key = e.key.toLowerCase();
    if (key === ' ') key = 'space';

    parts.push(key);
    return parts.join('+');
  }

  /**
   * Check if an element is currently focus-trapped
   */
  isFocusTrapped(element: HTMLElement): boolean {
    return this.focusStack.some((layer) => layer.element === element);
  }

  /**
   * Get current focus stack depth
   */
  getFocusDepth(): number {
    return this.focusStack.length;
  }

  /**
   * Destroy the service (cleanup)
   */
  destroy(): void {
    if (this.keydownListener) {
      window.removeEventListener('keydown', this.keydownListener, { capture: true });
    }
    this.attached = false;
    this.focusStack = [];
    this.globalShortcuts.clear();
  }
}

// Export singleton instance
export const KeyboardNavigationService = KeyboardNavigationServiceImpl.getInstance();

// Export types for use in components
export type { ShortcutHandler, KeyCombo, FocusTrapLayer };
