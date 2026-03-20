// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mount, unmount, flushSync } from 'svelte';
import ConfirmDialog from '../ConfirmDialog.svelte';

describe('ConfirmDialog', () => {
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
    it('should render dialog with title and message when visible is true', () => {
      // Arrange
      const props = {
        visible: true,
        title: 'Delete Item?',
        message: 'This action cannot be undone.',
        onConfirm: vi.fn(),
        onCancel: vi.fn(),
      };

      // Act
      const app = mount(ConfirmDialog, { target, props });
      flushSync();

      // Assert
      expect(target.querySelector('.cfd-dialog')).not.toBeNull();
      expect(target.textContent).toContain('Delete Item?');
      expect(target.textContent).toContain('This action cannot be undone.');
      unmount(app);
    });

    it('should not render when visible is false', () => {
      // Arrange
      const props = {
        visible: false,
        title: 'Delete Item?',
        message: 'This action cannot be undone.',
        onConfirm: vi.fn(),
        onCancel: vi.fn(),
      };

      // Act
      const app = mount(ConfirmDialog, { target, props });
      flushSync();

      // Assert
      expect(target.querySelector('.cfd-dialog')).toBeNull();
      unmount(app);
    });
  });

  describe('button rendering and labels', () => {
    it('should render cancel and confirm buttons with default labels', () => {
      // Arrange
      const props = {
        visible: true,
        title: 'Confirm',
        message: 'Are you sure?',
        onConfirm: vi.fn(),
        onCancel: vi.fn(),
      };

      // Act
      const app = mount(ConfirmDialog, { target, props });
      flushSync();

      // Assert
      const buttons = target.querySelectorAll('.cfd-btn');
      expect(buttons).toHaveLength(2);
      expect(buttons[0].textContent).toBe('Cancel');
      expect(buttons[1].textContent).toBe('Confirm');
      unmount(app);
    });

    it('should render custom confirm label', () => {
      // Arrange
      const props = {
        visible: true,
        title: 'Test',
        message: 'msg',
        confirmLabel: 'Delete Forever',
        onConfirm: vi.fn(),
        onCancel: vi.fn(),
      };

      // Act
      const app = mount(ConfirmDialog, { target, props });
      flushSync();

      // Assert
      const confirmBtn = target.querySelector('.cfd-btn--confirm');
      expect(confirmBtn?.textContent).toBe('Delete Forever');
      unmount(app);
    });

    it('should apply danger class when danger prop is true', () => {
      // Arrange
      const props = {
        visible: true,
        title: 'Delete',
        message: 'Permanent deletion',
        danger: true,
        onConfirm: vi.fn(),
        onCancel: vi.fn(),
      };

      // Act
      const app = mount(ConfirmDialog, { target, props });
      flushSync();

      // Assert
      const confirmBtn = target.querySelector('.cfd-btn--confirm');
      expect(confirmBtn?.classList.contains('cfd-btn--danger')).toBe(true);
      unmount(app);
    });
  });

  describe('button interactions', () => {
    it('should call onConfirm when confirm button clicked', () => {
      // Arrange
      const onConfirm = vi.fn();
      const onCancel = vi.fn();
      const props = {
        visible: true,
        title: 'Confirm',
        message: 'msg',
        onConfirm,
        onCancel,
      };

      // Act
      const app = mount(ConfirmDialog, { target, props });
      flushSync();
      const confirmBtn = target.querySelector('.cfd-btn--confirm') as HTMLButtonElement;
      confirmBtn.click();

      // Assert
      expect(onConfirm).toHaveBeenCalled();
      expect(onCancel).not.toHaveBeenCalled();
      unmount(app);
    });

    it('should call onCancel when cancel button clicked', () => {
      // Arrange
      const onConfirm = vi.fn();
      const onCancel = vi.fn();
      const props = {
        visible: true,
        title: 'Confirm',
        message: 'msg',
        onConfirm,
        onCancel,
      };

      // Act
      const app = mount(ConfirmDialog, { target, props });
      flushSync();
      const cancelBtn = target.querySelector('.cfd-btn--cancel') as HTMLButtonElement;
      cancelBtn.click();

      // Assert
      expect(onCancel).toHaveBeenCalled();
      expect(onConfirm).not.toHaveBeenCalled();
      unmount(app);
    });

    it('should call onCancel when backdrop clicked', () => {
      // Arrange
      const onConfirm = vi.fn();
      const onCancel = vi.fn();
      const props = {
        visible: true,
        title: 'Confirm',
        message: 'msg',
        onConfirm,
        onCancel,
      };

      // Act
      const app = mount(ConfirmDialog, { target, props });
      flushSync();
      const backdrop = target.querySelector('.cfd-backdrop') as HTMLElement;
      backdrop.click();

      // Assert
      expect(onCancel).toHaveBeenCalled();
      expect(onConfirm).not.toHaveBeenCalled();
      unmount(app);
    });

    it('should not call callback when dialog itself clicked (stop propagation)', () => {
      // Arrange
      const onConfirm = vi.fn();
      const onCancel = vi.fn();
      const props = {
        visible: true,
        title: 'Confirm',
        message: 'msg',
        onConfirm,
        onCancel,
      };

      // Act
      const app = mount(ConfirmDialog, { target, props });
      flushSync();
      const dialog = target.querySelector('.cfd-dialog') as HTMLElement;
      dialog.click();

      // Assert
      expect(onCancel).not.toHaveBeenCalled();
      expect(onConfirm).not.toHaveBeenCalled();
      unmount(app);
    });
  });

  describe('keyboard interactions', () => {
    it('should call onConfirm when Enter key pressed', () => {
      // Arrange
      const onConfirm = vi.fn();
      const onCancel = vi.fn();
      const props = {
        visible: true,
        title: 'Confirm',
        message: 'msg',
        onConfirm,
        onCancel,
      };

      // Act
      const app = mount(ConfirmDialog, { target, props });
      flushSync();
      const event = new KeyboardEvent('keydown', { key: 'Enter' });
      document.dispatchEvent(event);

      // Assert
      expect(onConfirm).toHaveBeenCalled();
      expect(onCancel).not.toHaveBeenCalled();
      unmount(app);
    });

    it('should call onCancel when Escape key pressed', () => {
      // Arrange
      const onConfirm = vi.fn();
      const onCancel = vi.fn();
      const props = {
        visible: true,
        title: 'Confirm',
        message: 'msg',
        onConfirm,
        onCancel,
      };

      // Act
      const app = mount(ConfirmDialog, { target, props });
      flushSync();
      const event = new KeyboardEvent('keydown', { key: 'Escape' });
      document.dispatchEvent(event);

      // Assert
      expect(onCancel).toHaveBeenCalled();
      expect(onConfirm).not.toHaveBeenCalled();
      unmount(app);
    });

    it('should not respond to keyboard when visible is false', () => {
      // Arrange
      const onConfirm = vi.fn();
      const onCancel = vi.fn();
      const props = {
        visible: false,
        title: 'Confirm',
        message: 'msg',
        onConfirm,
        onCancel,
      };

      // Act
      const app = mount(ConfirmDialog, { target, props });
      flushSync();
      const event = new KeyboardEvent('keydown', { key: 'Enter' });
      document.dispatchEvent(event);

      // Assert
      expect(onConfirm).not.toHaveBeenCalled();
      expect(onCancel).not.toHaveBeenCalled();
      unmount(app);
    });
  });

  describe('accessibility attributes', () => {
    it('should have alertdialog role and modal properties', () => {
      // Arrange
      const props = {
        visible: true,
        title: 'A11y Test',
        message: 'msg',
        onConfirm: vi.fn(),
        onCancel: vi.fn(),
      };

      // Act
      const app = mount(ConfirmDialog, { target, props });
      flushSync();
      const dialog = target.querySelector('.cfd-dialog');

      // Assert
      expect(dialog?.getAttribute('role')).toBe('alertdialog');
      expect(dialog?.getAttribute('aria-modal')).toBe('true');
      unmount(app);
    });

    it('should link title and message via aria-labelledby and aria-describedby', () => {
      // Arrange
      const props = {
        visible: true,
        title: 'Delete Confirmation',
        message: 'This cannot be undone',
        onConfirm: vi.fn(),
        onCancel: vi.fn(),
      };

      // Act
      const app = mount(ConfirmDialog, { target, props });
      flushSync();
      const dialog = target.querySelector('.cfd-dialog');

      // Assert
      expect(dialog?.getAttribute('aria-labelledby')).toBe('cfd-title');
      expect(dialog?.getAttribute('aria-describedby')).toBe('cfd-msg');
      expect(target.querySelector('#cfd-title')).not.toBeNull();
      expect(target.querySelector('#cfd-msg')).not.toBeNull();
      unmount(app);
    });

    it('should have accessible button labels', () => {
      // Arrange
      const props = {
        visible: true,
        title: 'Delete File',
        message: 'msg',
        confirmLabel: 'Remove',
        onConfirm: vi.fn(),
        onCancel: vi.fn(),
      };

      // Act
      const app = mount(ConfirmDialog, { target, props });
      flushSync();
      const cancelBtn = target.querySelector('.cfd-btn--cancel');
      const confirmBtn = target.querySelector('.cfd-btn--confirm');

      // Assert
      expect(cancelBtn?.getAttribute('aria-label')).toContain('Cancel');
      expect(confirmBtn?.getAttribute('aria-label')).toContain('Remove');
      unmount(app);
    });
  });
});
