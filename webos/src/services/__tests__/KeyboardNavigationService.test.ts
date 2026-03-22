/**
 * KeyboardNavigationService Test Suite
 *
 * Tests:
 * - Focus trap set/clear
 * - Stack LIFO order
 * - Shortcut registration/handling
 * - Escape key behavior
 * - KeyDown event delegation
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { KeyboardNavigationService } from '../KeyboardNavigationService';

describe('KeyboardNavigationService', () => {
  let service: typeof KeyboardNavigationService;

  beforeEach(() => {
    service = KeyboardNavigationService;
    service.init();
  });

  afterEach(() => {
    service.destroy();
  });

  describe('Focus Trap Management', () => {
    it('should set focus trap on element', () => {
      const element = document.createElement('div');
      document.body.appendChild(element);

      service.setFocusTrap(element);

      expect(service.isFocusTrapped(element)).toBe(true);
      expect(service.getFocusDepth()).toBe(1);
      expect(document.activeElement).toBe(element);

      document.body.removeChild(element);
    });

    it('should clear focus trap from element', () => {
      const element = document.createElement('div');
      document.body.appendChild(element);

      service.setFocusTrap(element);
      expect(service.isFocusTrapped(element)).toBe(true);

      service.clearFocusTrap(element);
      expect(service.isFocusTrapped(element)).toBe(false);
      expect(service.getFocusDepth()).toBe(0);

      document.body.removeChild(element);
    });

    it('should return cleanup function from setFocusTrap', () => {
      const element = document.createElement('div');
      document.body.appendChild(element);

      const cleanup = service.setFocusTrap(element);
      expect(service.isFocusTrapped(element)).toBe(true);

      cleanup();
      expect(service.isFocusTrapped(element)).toBe(false);

      document.body.removeChild(element);
    });

    it('should restore previous focus when clearing top trap', () => {
      const button = document.createElement('button');
      const modal = document.createElement('div');
      document.body.appendChild(button);
      document.body.appendChild(modal);

      button.focus();
      expect(document.activeElement).toBe(button);

      service.setFocusTrap(modal);
      expect(document.activeElement).toBe(modal);

      service.clearFocusTrap(modal);
      expect(document.activeElement).toBe(button);

      document.body.removeChild(button);
      document.body.removeChild(modal);
    });

    it('should handle multiple focus traps in LIFO order', () => {
      const modal1 = document.createElement('div');
      const modal2 = document.createElement('div');
      document.body.appendChild(modal1);
      document.body.appendChild(modal2);

      service.setFocusTrap(modal1);
      expect(service.getFocusDepth()).toBe(1);

      service.setFocusTrap(modal2);
      expect(service.getFocusDepth()).toBe(2);

      service.clearFocusTrap(modal2);
      expect(service.getFocusDepth()).toBe(1);
      expect(service.isFocusTrapped(modal1)).toBe(true);

      service.clearFocusTrap(modal1);
      expect(service.getFocusDepth()).toBe(0);

      document.body.removeChild(modal1);
      document.body.removeChild(modal2);
    });
  });

  describe('Shortcut Registration', () => {
    it('should register global shortcuts', () => {
      const handler = vi.fn();
      service.registerShortcut('ctrl+k', handler);

      const event = new KeyboardEvent('keydown', {
        key: 'k',
        ctrlKey: true,
      });

      window.dispatchEvent(event);
      expect(handler).toHaveBeenCalled();
    });

    it('should unregister global shortcuts', () => {
      const handler = vi.fn();
      service.registerShortcut('ctrl+k', handler);
      service.unregisterShortcut('ctrl+k');

      const event = new KeyboardEvent('keydown', {
        key: 'k',
        ctrlKey: true,
      });

      window.dispatchEvent(event);
      expect(handler).not.toHaveBeenCalled();
    });

    it('should handle focus trap shortcuts with priority', () => {
      const globalHandler = vi.fn();
      const localHandler = vi.fn();

      const element = document.createElement('div');
      document.body.appendChild(element);

      service.registerShortcut('ctrl+k', globalHandler);
      service.setFocusTrap(element, { enter: localHandler });

      const event = new KeyboardEvent('keydown', {
        key: 'Enter',
        ctrlKey: false,
      });
      window.dispatchEvent(event);

      // Focus trap handler should be called
      expect(localHandler).toHaveBeenCalled();

      document.body.removeChild(element);
    });

    it('should normalize key combinations', () => {
      const handler = vi.fn();
      service.registerShortcut('Ctrl+Shift+K', handler);

      const event = new KeyboardEvent('keydown', {
        key: 'K',
        ctrlKey: true,
        shiftKey: true,
      });

      window.dispatchEvent(event);
      expect(handler).toHaveBeenCalled();
    });

    it('should handle space key correctly', () => {
      const handler = vi.fn();
      const element = document.createElement('div');
      document.body.appendChild(element);

      service.setFocusTrap(element, { space: handler });

      const event = new KeyboardEvent('keydown', {
        key: ' ',
        bubbles: true,
      });

      element.dispatchEvent(event);
      expect(handler).toHaveBeenCalled();

      document.body.removeChild(element);
    });
  });

  describe('Escape Key Behavior', () => {
    it('should close top-most focus trap on Escape', () => {
      const modal1 = document.createElement('div');
      const modal2 = document.createElement('div');
      document.body.appendChild(modal1);
      document.body.appendChild(modal2);

      service.setFocusTrap(modal1);
      service.setFocusTrap(modal2);

      expect(service.getFocusDepth()).toBe(2);

      const event = new KeyboardEvent('keydown', { key: 'Escape' });
      window.dispatchEvent(event);

      expect(service.getFocusDepth()).toBe(1);
      expect(service.isFocusTrapped(modal2)).toBe(false);

      document.body.removeChild(modal1);
      document.body.removeChild(modal2);
    });

    it('should prevent default on Escape', () => {
      const modal = document.createElement('div');
      document.body.appendChild(modal);

      service.setFocusTrap(modal);

      const event = new KeyboardEvent('keydown', {
        key: 'Escape',
        cancelable: true,
      });

      const prevented = window.dispatchEvent(event);
      expect(prevented).toBe(false); // Event was prevented

      document.body.removeChild(modal);
    });
  });

  describe('KeyDown Event Delegation', () => {
    it('should stop propagation for handled shortcuts', () => {
      const handler = vi.fn();
      const element = document.createElement('div');
      document.body.appendChild(element);

      service.setFocusTrap(element, { enter: handler });

      const event = new KeyboardEvent('keydown', {
        key: 'Enter',
        bubbles: true,
        cancelable: true,
      });

      element.dispatchEvent(event);
      expect(handler).toHaveBeenCalled();

      document.body.removeChild(element);
    });

    it('should not interfere with unhandled keys', () => {
      const element = document.createElement('div');
      document.body.appendChild(element);

      service.setFocusTrap(element, {});

      const event = new KeyboardEvent('keydown', {
        key: 'a',
        bubbles: true,
        cancelable: true,
      });

      const propagated = element.dispatchEvent(event);
      expect(propagated).toBe(true); // Event was not prevented

      document.body.removeChild(element);
    });
  });

  describe('Edge Cases', () => {
    it('should handle clearing non-existent trap gracefully', () => {
      const element = document.createElement('div');

      expect(() => service.clearFocusTrap(element)).not.toThrow();
    });

    it('should handle multiple init calls', () => {
      service.init();
      service.init();

      const element = document.createElement('div');
      document.body.appendChild(element);

      service.setFocusTrap(element);
      expect(service.getFocusDepth()).toBe(1);

      document.body.removeChild(element);
    });

    it('should clean up all state on destroy', () => {
      const element = document.createElement('div');
      document.body.appendChild(element);

      service.setFocusTrap(element);
      service.registerShortcut('ctrl+k', () => {});

      service.destroy();

      expect(service.getFocusDepth()).toBe(0);
      expect(service.isFocusTrapped(element)).toBe(false);

      document.body.removeChild(element);
    });

    it('should set tabindex="-1" if element has no tabindex', () => {
      const element = document.createElement('div');
      document.body.appendChild(element);

      service.setFocusTrap(element);
      expect(element.getAttribute('tabindex')).toBe('-1');

      document.body.removeChild(element);
    });

    it('should preserve existing tabindex', () => {
      const element = document.createElement('div');
      element.setAttribute('tabindex', '0');
      document.body.appendChild(element);

      service.setFocusTrap(element);
      expect(element.getAttribute('tabindex')).toBe('0');

      document.body.removeChild(element);
    });
  });

  describe('Accessibility', () => {
    it('should always allow Escape to close traps (WCAG 2.1.2)', () => {
      const element = document.createElement('div');
      document.body.appendChild(element);

      // Register escape handler that tries to prevent
      service.setFocusTrap(element, {
        escape: () => {
          // Even with local handler, trap should close
        },
      });

      expect(service.getFocusDepth()).toBe(1);

      const event = new KeyboardEvent('keydown', { key: 'Escape' });
      window.dispatchEvent(event);

      // Trap should be closed regardless of local handler
      expect(service.getFocusDepth()).toBe(0);

      document.body.removeChild(element);
    });

    it('should maintain focus order (WCAG 2.4.3)', () => {
      const button1 = document.createElement('button');
      const modal = document.createElement('div');
      const button2 = document.createElement('button');
      document.body.appendChild(button1);
      document.body.appendChild(modal);
      document.body.appendChild(button2);

      button1.focus();
      service.setFocusTrap(modal);
      service.clearFocusTrap(modal);

      // Focus should return to button1
      expect(document.activeElement).toBe(button1);

      document.body.removeChild(button1);
      document.body.removeChild(modal);
      document.body.removeChild(button2);
    });
  });
});
