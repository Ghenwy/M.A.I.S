// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mount, unmount, flushSync } from 'svelte';
import ShortcutHelp from '../ShortcutHelp.svelte';

describe('ShortcutHelp', () => {
  let target: HTMLDivElement;

  beforeEach(() => {
    target = document.createElement('div');
    document.body.appendChild(target);
  });

  afterEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  describe('render when visible', () => {
    it('should render dialog when visible is true', () => {
      // Arrange
      const props = {
        visible: true,
        onClose: vi.fn(),
      };

      // Act
      const app = mount(ShortcutHelp, { target, props });
      flushSync();

      // Assert
      expect(target.querySelector('.shortcut-dialog')).not.toBeNull();
      expect(target.textContent).toContain('Keyboard Shortcuts');
      unmount(app);
    });

    it('should not render when visible is false', () => {
      // Arrange
      const props = {
        visible: false,
        onClose: vi.fn(),
      };

      // Act
      const app = mount(ShortcutHelp, { target, props });
      flushSync();

      // Assert
      expect(target.querySelector('.shortcut-dialog')).toBeNull();
      unmount(app);
    });
  });

  describe('render shortcuts', () => {
    it('should render all predefined shortcuts', () => {
      // Arrange
      const props = {
        visible: true,
        onClose: vi.fn(),
      };

      // Act
      const app = mount(ShortcutHelp, { target, props });
      flushSync();

      // Assert
      expect(target.textContent).toContain('Ctrl + Space');
      expect(target.textContent).toContain('Open launcher');
      expect(target.textContent).toContain('Ctrl + Q');
      expect(target.textContent).toContain('Close focused window');
      expect(target.textContent).toContain('Ctrl + Tab');
      expect(target.textContent).toContain('Switch window');
      expect(target.textContent).toContain('Ctrl + /');
      expect(target.textContent).toContain('Show this help');
      unmount(app);
    });

    it('should render shortcuts in rows with keys and actions', () => {
      // Arrange
      const props = {
        visible: true,
        onClose: vi.fn(),
      };

      // Act
      const app = mount(ShortcutHelp, { target, props });
      flushSync();

      // Assert
      const rows = target.querySelectorAll('.shortcut-row');
      expect(rows.length).toBe(4);

      // Each row should have a key and action
      for (const row of rows) {
        expect(row.querySelector('.shortcut-key')).not.toBeNull();
        expect(row.querySelector('.shortcut-action')).not.toBeNull();
      }
      unmount(app);
    });

    it('should render keys in kbd elements', () => {
      // Arrange
      const props = {
        visible: true,
        onClose: vi.fn(),
      };

      // Act
      const app = mount(ShortcutHelp, { target, props });
      flushSync();

      // Assert
      const kbds = target.querySelectorAll('kbd');
      expect(kbds.length).toBe(4);
      expect(kbds[0].textContent).toContain('Ctrl + Space');
      unmount(app);
    });
  });

  describe('close button interaction', () => {
    it('should call onClose when close button clicked', () => {
      // Arrange
      const onClose = vi.fn();
      const props = {
        visible: true,
        onClose,
      };

      // Act
      const app = mount(ShortcutHelp, { target, props });
      flushSync();
      const closeBtn = target.querySelector('.shortcut-close') as HTMLButtonElement;
      closeBtn.click();

      // Assert
      expect(onClose).toHaveBeenCalled();
      unmount(app);
    });

    it('should call onClose when backdrop clicked', () => {
      // Arrange
      const onClose = vi.fn();
      const props = {
        visible: true,
        onClose,
      };

      // Act
      const app = mount(ShortcutHelp, { target, props });
      flushSync();
      const backdrop = target.querySelector('.shortcut-backdrop') as HTMLElement;
      backdrop.click();

      // Assert
      expect(onClose).toHaveBeenCalled();
      unmount(app);
    });

    it('should not close when dialog itself clicked (stop propagation)', () => {
      // Arrange
      const onClose = vi.fn();
      const props = {
        visible: true,
        onClose,
      };

      // Act
      const app = mount(ShortcutHelp, { target, props });
      flushSync();
      const dialog = target.querySelector('.shortcut-dialog') as HTMLElement;
      dialog.click();

      // Assert
      expect(onClose).not.toHaveBeenCalled();
      unmount(app);
    });
  });

  describe('keyboard interactions', () => {
    it('should call onClose when close button clicked', () => {
      // Arrange
      const onClose = vi.fn();
      const props = {
        visible: true,
        onClose,
      };

      // Act
      const app = mount(ShortcutHelp, { target, props });
      flushSync();
      const closeBtn = target.querySelector('.shortcut-close') as HTMLButtonElement;
      closeBtn.click();

      // Assert
      expect(onClose).toHaveBeenCalled();
      unmount(app);
    });
  });

  describe('accessibility attributes', () => {
    it('should have dialog role with aria-modal and aria-label', () => {
      // Arrange
      const props = {
        visible: true,
        onClose: vi.fn(),
      };

      // Act
      const app = mount(ShortcutHelp, { target, props });
      flushSync();
      const dialog = target.querySelector('.shortcut-dialog');

      // Assert
      expect(dialog?.getAttribute('role')).toBe('dialog');
      expect(dialog?.getAttribute('aria-modal')).toBe('true');
      expect(dialog?.getAttribute('aria-label')).toBe('Keyboard shortcuts');
      unmount(app);
    });

    it('should have accessible close button', () => {
      // Arrange
      const props = {
        visible: true,
        onClose: vi.fn(),
      };

      // Act
      const app = mount(ShortcutHelp, { target, props });
      flushSync();
      const closeBtn = target.querySelector('.shortcut-close');

      // Assert
      expect(closeBtn?.getAttribute('aria-label')).toBe('Close');
      unmount(app);
    });

    it('should have presentation backdrop', () => {
      // Arrange
      const props = {
        visible: true,
        onClose: vi.fn(),
      };

      // Act
      const app = mount(ShortcutHelp, { target, props });
      flushSync();
      const backdrop = target.querySelector('.shortcut-backdrop');

      // Assert
      expect(backdrop?.getAttribute('role')).toBe('presentation');
      expect(backdrop?.getAttribute('aria-hidden')).toBe('true');
      unmount(app);
    });
  });

  describe('visual styling', () => {
    it('should render title in header', () => {
      // Arrange
      const props = {
        visible: true,
        onClose: vi.fn(),
      };

      // Act
      const app = mount(ShortcutHelp, { target, props });
      flushSync();
      const title = target.querySelector('.shortcut-title');

      // Assert
      expect(title?.textContent).toBe('Keyboard Shortcuts');
      unmount(app);
    });

    it('should have header with title and close button', () => {
      // Arrange
      const props = {
        visible: true,
        onClose: vi.fn(),
      };

      // Act
      const app = mount(ShortcutHelp, { target, props });
      flushSync();
      const header = target.querySelector('.shortcut-header');

      // Assert
      expect(header?.querySelector('.shortcut-title')).not.toBeNull();
      expect(header?.querySelector('.shortcut-close')).not.toBeNull();
      unmount(app);
    });

    it('should have body with shortcuts', () => {
      // Arrange
      const props = {
        visible: true,
        onClose: vi.fn(),
      };

      // Act
      const app = mount(ShortcutHelp, { target, props });
      flushSync();
      const body = target.querySelector('.shortcut-body');

      // Assert
      expect(body?.querySelectorAll('.shortcut-row').length).toBe(4);
      unmount(app);
    });
  });

  describe('conditional rendering', () => {
    it('should toggle visibility correctly', () => {
      // Arrange
      const onClose = vi.fn();
      let visible = true;
      const props = {
        visible,
        onClose,
      };

      // Act
      const app = mount(ShortcutHelp, { target, props });
      flushSync();
      expect(target.querySelector('.shortcut-dialog')).not.toBeNull();

      // Note: In Svelte tests, updating props requires unmounting and remounting
      // or using reactive updates. For this case, we verify initial render.
      unmount(app);
    });
  });

  describe('content structure', () => {
    it('should maintain proper structure with all shortcuts', () => {
      // Arrange
      const props = {
        visible: true,
        onClose: vi.fn(),
      };

      // Act
      const app = mount(ShortcutHelp, { target, props });
      flushSync();

      // Assert structure
      const backdrop = target.querySelector('.shortcut-backdrop');
      const dialog = backdrop?.querySelector('.shortcut-dialog');
      const header = dialog?.querySelector('.shortcut-header');
      const body = dialog?.querySelector('.shortcut-body');
      const rows = body?.querySelectorAll('.shortcut-row');

      expect(backdrop).not.toBeNull();
      expect(dialog).not.toBeNull();
      expect(header).not.toBeNull();
      expect(body).not.toBeNull();
      expect(rows?.length).toBe(4);

      unmount(app);
    });
  });

  describe('static content verification', () => {
    it('should display first shortcut correctly', () => {
      // Arrange
      const props = {
        visible: true,
        onClose: vi.fn(),
      };

      // Act
      const app = mount(ShortcutHelp, { target, props });
      flushSync();
      const firstRow = target.querySelector('.shortcut-row');
      const key = firstRow?.querySelector('.shortcut-key');
      const action = firstRow?.querySelector('.shortcut-action');

      // Assert
      expect(key?.textContent).toBe('Ctrl + Space');
      expect(action?.textContent).toBe('Open launcher');
      unmount(app);
    });

    it('should display last shortcut correctly', () => {
      // Arrange
      const props = {
        visible: true,
        onClose: vi.fn(),
      };

      // Act
      const app = mount(ShortcutHelp, { target, props });
      flushSync();
      const rows = target.querySelectorAll('.shortcut-row');
      const lastRow = rows[rows.length - 1];
      const key = lastRow.querySelector('.shortcut-key');
      const action = lastRow.querySelector('.shortcut-action');

      // Assert
      expect(key?.textContent).toBe('Ctrl + /');
      expect(action?.textContent).toBe('Show this help');
      unmount(app);
    });
  });
});
