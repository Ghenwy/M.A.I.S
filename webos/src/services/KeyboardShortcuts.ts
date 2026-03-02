export type ShortcutHandler = (e: KeyboardEvent) => void;

export interface ShortcutCombo {
  key: string;
  ctrl?: boolean;
  shift?: boolean;
  alt?: boolean;
  meta?: boolean;
}

function parseCombo(combo: string): ShortcutCombo {
  const parts = combo.toLowerCase().split('+');
  const key = parts[parts.length - 1];
  return {
    key,
    ctrl: parts.includes('ctrl') || parts.includes('cmd') || parts.includes('meta'),
    shift: parts.includes('shift'),
    alt: parts.includes('alt'),
    meta: parts.includes('meta') || parts.includes('cmd'),
  };
}

function matchCombo(e: KeyboardEvent, combo: ShortcutCombo): boolean {
  let eKey = e.key.toLowerCase();
  if (eKey === ' ') eKey = 'space';
  // Normalize Ctrl/Cmd: treat both as the same modifier
  const hasCtrlOrMeta = e.ctrlKey || e.metaKey;
  if (eKey !== combo.key) return false;
  if (!!combo.ctrl !== hasCtrlOrMeta) return false;
  if (!!combo.shift !== e.shiftKey) return false;
  if (!!combo.alt !== e.altKey) return false;
  return true;
}

class KeyboardShortcutsImpl {
  private shortcuts: Map<string, { combo: ShortcutCombo; handler: ShortcutHandler }> = new Map();
  private attached = false;

  init(): void {
    if (this.attached) return;
    window.addEventListener('keydown', this.handleKeydown, { capture: true });
    this.attached = true;
    this.registerDefaults();
  }

  destroy(): void {
    window.removeEventListener('keydown', this.handleKeydown, { capture: true });
    this.attached = false;
  }

  register(combo: string, handler: ShortcutHandler): void {
    const parsed = parseCombo(combo);
    this.shortcuts.set(combo.toLowerCase(), { combo: parsed, handler });
  }

  unregister(combo: string): void {
    this.shortcuts.delete(combo.toLowerCase());
  }

  private handleKeydown = (e: KeyboardEvent): void => {
    for (const { combo, handler } of this.shortcuts.values()) {
      if (matchCombo(e, combo)) {
        handler(e);
        // Do not break: allow multiple handlers for same combo
      }
    }
  };

  private registerDefaults(): void {
    // Ctrl+Space / Cmd+Space: open launcher
    this.register('ctrl+space', (e) => {
      e.preventDefault();
      window.dispatchEvent(new CustomEvent('os:launcher:toggle'));
    });

    // Ctrl+Q / Cmd+Q: close focused window
    this.register('ctrl+q', (e) => {
      e.preventDefault();
      window.dispatchEvent(new CustomEvent('os:window:close-focused'));
    });

    // Ctrl+Tab / Cmd+Tab: switch window
    this.register('ctrl+tab', (e) => {
      e.preventDefault();
      window.dispatchEvent(new CustomEvent('os:window:switch'));
    });
  }
}

export const KeyboardShortcuts = new KeyboardShortcutsImpl();
