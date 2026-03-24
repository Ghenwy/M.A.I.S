import { sanitizeHtml } from '../services/SanitizerService';

/**
 * PopoverManager — Manages popover lifecycle for top panel.
 * Single responsibility: create, position, and dismiss popovers.
 */
export class PopoverManager {
  private activePopover: HTMLElement | null = null;
  private dismissHandler: ((e: MouseEvent) => void) | null = null;
  private escHandler: ((e: KeyboardEvent) => void) | null = null;
  private lastFocusedElement: Element | null = null;

  create(html: string, anchor: HTMLElement): void {
    this.dismiss();

    this.lastFocusedElement = document.activeElement;

    const pop = document.createElement('div');
    pop.className = 'os-glass-overlay';
    pop.innerHTML = sanitizeHtml(html);
    pop.style.cssText = [
      'position: fixed',
      'top: calc(var(--os-height-top-panel) + 4px)',
      'min-width: 200px',
      'padding: var(--os-space-4)',
      'border-radius: var(--os-radius-md)',
      'font-family: var(--os-font-ui)',
      'font-size: var(--os-text-sm)',
      'color: var(--os-text-primary)',
      'z-index: 6000',
      'animation: os-panel-slide-down var(--os-dur-panel) var(--os-ease-decelerate) forwards',
    ].join(';');

    const anchorRect = anchor.getBoundingClientRect();
    const left = Math.max(8, anchorRect.left + anchorRect.width / 2 - 100);
    pop.style.left = `${left}px`;

    pop.setAttribute('tabindex', '-1');
    document.body.appendChild(pop);
    this.activePopover = pop;

    this.escHandler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        this.dismiss();
      }
    };
    document.addEventListener('keydown', this.escHandler);

    this.dismissHandler = (e: MouseEvent) => {
      if (!pop.contains(e.target as Node) && !anchor.contains(e.target as Node)) {
        this.dismiss();
      }
    };
    setTimeout(() => {
      const dismissHandler = this.dismissHandler;
      if (dismissHandler) {
        document.addEventListener('click', dismissHandler);
      }
      pop.focus();
    }, 0);
  }

  toggle(html: string, anchor: HTMLElement): void {
    if (this.activePopover) {
      this.dismiss();
      return;
    }
    this.create(html, anchor);
  }

  dismiss(): void {
    if (this.activePopover) {
      this.activePopover.remove();
      this.activePopover = null;
    }
    if (this.dismissHandler) {
      document.removeEventListener('click', this.dismissHandler);
      this.dismissHandler = null;
    }
    if (this.escHandler) {
      document.removeEventListener('keydown', this.escHandler);
      this.escHandler = null;
    }
    if (this.lastFocusedElement instanceof HTMLElement) {
      this.lastFocusedElement.focus();
    }
  }

  getActivePopover(): HTMLElement | null {
    return this.activePopover;
  }

  destroy(): void {
    this.dismiss();
  }
}
