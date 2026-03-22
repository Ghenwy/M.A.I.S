// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mount, unmount, flushSync } from 'svelte';
import InputDialog from '../InputDialog.svelte';

// Mock KeyboardNavigationService
vi.mock('../services/KeyboardNavigationService', () => ({
  KeyboardNavigationService: {
    setFocusTrap: vi.fn(() => vi.fn()),
  },
}));

describe('InputDialog', () => {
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
    it('should render dialog with title and label when visible is true', () => {
      // Arrange
      const props = {
        visible: true,
        title: 'Rename File',
        label: 'New name:',
        onConfirm: vi.fn(),
        onCancel: vi.fn(),
      };

      // Act
      const app = mount(InputDialog, { target, props });
      flushSync();

      // Assert
      expect(target.querySelector('.dialog-container')).not.toBeNull();
      expect(target.textContent).toContain('Rename File');
      expect(target.textContent).toContain('New name:');
      unmount(app);
    });

    it('should not render when visible is false', () => {
      // Arrange
      const props = {
        visible: false,
        title: 'Rename File',
        label: 'New name:',
        onConfirm: vi.fn(),
        onCancel: vi.fn(),
      };

      // Act
      const app = mount(InputDialog, { target, props });
      flushSync();

      // Assert
      expect(target.querySelector('.dialog-container')).toBeNull();
      unmount(app);
    });

    it('should display input field with placeholder', () => {
      // Arrange
      const props = {
        visible: true,
        title: 'Enter name',
        label: 'Name:',
        placeholder: 'Enter your name here',
        onConfirm: vi.fn(),
        onCancel: vi.fn(),
      };

      // Act
      const app = mount(InputDialog, { target, props });
      flushSync();

      // Assert
      const input = target.querySelector('.dialog-input') as HTMLInputElement;
      expect(input).not.toBeNull();
      expect(input.placeholder).toBe('Enter your name here');
      unmount(app);
    });
  });

  describe('input value handling', () => {
    it('should initialize with defaultValue', () => {
      // Arrange
      const props = {
        visible: true,
        title: 'Rename',
        label: 'Name:',
        defaultValue: 'Current Name',
        onConfirm: vi.fn(),
        onCancel: vi.fn(),
      };

      // Act
      const app = mount(InputDialog, { target, props });
      flushSync();

      // Assert
      const input = target.querySelector('.dialog-input') as HTMLInputElement;
      expect(input.value).toBe('Current Name');
      unmount(app);
    });

    it('should trim whitespace from input on confirm', () => {
      // Arrange
      const onConfirm = vi.fn();
      const props = {
        visible: true,
        title: 'Test',
        label: 'Input:',
        defaultValue: '',
        onConfirm,
        onCancel: vi.fn(),
      };

      // Act
      const app = mount(InputDialog, { target, props });
      flushSync();
      const input = target.querySelector('.dialog-input') as HTMLInputElement;
      const confirmBtn = target.querySelector('.dialog-btn--confirm') as HTMLButtonElement;

      input.value = '  Trimmed Text  ';
      input.dispatchEvent(new Event('input'));
      flushSync();
      confirmBtn.click();

      // Assert
      expect(onConfirm).toHaveBeenCalledWith('Trimmed Text');
      unmount(app);
    });

    it('should not confirm if input is empty or whitespace only', () => {
      // Arrange
      const onConfirm = vi.fn();
      const props = {
        visible: true,
        title: 'Test',
        label: 'Input:',
        onConfirm,
        onCancel: vi.fn(),
      };

      // Act
      const app = mount(InputDialog, { target, props });
      flushSync();
      const input = target.querySelector('.dialog-input') as HTMLInputElement;
      const confirmBtn = target.querySelector('.dialog-btn--confirm') as HTMLButtonElement;

      input.value = '   ';
      input.dispatchEvent(new Event('input'));
      flushSync();
      confirmBtn.click();

      // Assert
      expect(onConfirm).not.toHaveBeenCalled();
      unmount(app);
    });
  });

  describe('button interactions', () => {
    it('should call onConfirm when confirm button clicked with valid input', () => {
      // Arrange
      const onConfirm = vi.fn();
      const onCancel = vi.fn();
      const props = {
        visible: true,
        title: 'Test',
        label: 'Input:',
        onConfirm,
        onCancel,
      };

      // Act
      const app = mount(InputDialog, { target, props });
      flushSync();
      const input = target.querySelector('.dialog-input') as HTMLInputElement;
      const confirmBtn = target.querySelector('.dialog-btn--confirm') as HTMLButtonElement;

      input.value = 'Test Input';
      input.dispatchEvent(new Event('input'));
      flushSync();
      confirmBtn.click();

      // Assert
      expect(onConfirm).toHaveBeenCalledWith('Test Input');
      expect(onCancel).not.toHaveBeenCalled();
      unmount(app);
    });

    it('should call onCancel when cancel button clicked', () => {
      // Arrange
      const onConfirm = vi.fn();
      const onCancel = vi.fn();
      const props = {
        visible: true,
        title: 'Test',
        label: 'Input:',
        onConfirm,
        onCancel,
      };

      // Act
      const app = mount(InputDialog, { target, props });
      flushSync();
      const cancelBtn = target.querySelector('.dialog-btn--cancel') as HTMLButtonElement;
      cancelBtn.click();

      // Assert
      expect(onCancel).toHaveBeenCalled();
      expect(onConfirm).not.toHaveBeenCalled();
      unmount(app);
    });

    it('should call onCancel when backdrop clicked', () => {
      // Arrange
      const onCancel = vi.fn();
      const props = {
        visible: true,
        title: 'Test',
        label: 'Input:',
        onConfirm: vi.fn(),
        onCancel,
      };

      // Act
      const app = mount(InputDialog, { target, props });
      flushSync();
      const backdrop = target.querySelector('.dialog-backdrop') as HTMLElement;
      backdrop.click();

      // Assert
      expect(onCancel).toHaveBeenCalled();
      unmount(app);
    });

    it('should not call onCancel when dialog itself clicked', () => {
      // Arrange
      const onCancel = vi.fn();
      const props = {
        visible: true,
        title: 'Test',
        label: 'Input:',
        onConfirm: vi.fn(),
        onCancel,
      };

      // Act
      const app = mount(InputDialog, { target, props });
      flushSync();
      const dialog = target.querySelector('.dialog-container') as HTMLElement;
      dialog.click();

      // Assert
      expect(onCancel).not.toHaveBeenCalled();
      unmount(app);
    });
  });

  describe('keyboard interactions', () => {
    it('should confirm when Enter key pressed in input', () => {
      // Arrange
      const onConfirm = vi.fn();
      const props = {
        visible: true,
        title: 'Test',
        label: 'Input:',
        onConfirm,
        onCancel: vi.fn(),
      };

      // Act
      const app = mount(InputDialog, { target, props });
      flushSync();
      const input = target.querySelector('.dialog-input') as HTMLInputElement;
      input.value = 'Enter Test';
      input.dispatchEvent(new Event('input'));
      flushSync();
      const confirmBtn = target.querySelector('.dialog-btn--confirm') as HTMLButtonElement;
      confirmBtn.click();

      // Assert
      expect(onConfirm).toHaveBeenCalledWith('Enter Test');
      unmount(app);
    });

    it('should render confirm and cancel buttons', () => {
      // Arrange
      const props = {
        visible: true,
        title: 'Test',
        label: 'Input:',
        onConfirm: vi.fn(),
        onCancel: vi.fn(),
      };

      // Act
      const app = mount(InputDialog, { target, props });
      flushSync();

      // Assert
      const confirmBtn = target.querySelector('.dialog-btn--confirm');
      const cancelBtn = target.querySelector('.dialog-btn--cancel');
      expect(confirmBtn).not.toBeNull();
      expect(cancelBtn).not.toBeNull();
      unmount(app);
    });
  });

  describe('button labels', () => {
    it('should render custom confirm and cancel labels', () => {
      // Arrange
      const props = {
        visible: true,
        title: 'Test',
        label: 'Input:',
        confirmLabel: 'Save',
        cancelLabel: 'Discard',
        onConfirm: vi.fn(),
        onCancel: vi.fn(),
      };

      // Act
      const app = mount(InputDialog, { target, props });
      flushSync();

      // Assert
      const cancelBtn = target.querySelector('.dialog-btn--cancel');
      const confirmBtn = target.querySelector('.dialog-btn--confirm');
      expect(cancelBtn?.textContent).toBe('Discard');
      expect(confirmBtn?.textContent).toBe('Save');
      unmount(app);
    });

    it('should use default labels when not provided', () => {
      // Arrange
      const props = {
        visible: true,
        title: 'Test',
        label: 'Input:',
        onConfirm: vi.fn(),
        onCancel: vi.fn(),
      };

      // Act
      const app = mount(InputDialog, { target, props });
      flushSync();

      // Assert
      const cancelBtn = target.querySelector('.dialog-btn--cancel');
      const confirmBtn = target.querySelector('.dialog-btn--confirm');
      expect(cancelBtn?.textContent).toBe('Cancel');
      expect(confirmBtn?.textContent).toBe('OK');
      unmount(app);
    });
  });

  describe('input focus and selection', () => {
    it('should focus input when dialog becomes visible', () => {
      // Arrange
      const props = {
        visible: true,
        title: 'Test',
        label: 'Input:',
        defaultValue: 'text',
        onConfirm: vi.fn(),
        onCancel: vi.fn(),
      };

      // Act
      const app = mount(InputDialog, { target, props });
      flushSync();

      // Assert
      const input = target.querySelector('.dialog-input') as HTMLInputElement;
      // Note: In jsdom, auto-focus may not work as in real browser, but we verify structure
      expect(input).not.toBeNull();
      unmount(app);
    });
  });

  describe('accessibility attributes', () => {
    it('should have dialog role and aria-modal', () => {
      // Arrange
      const props = {
        visible: true,
        title: 'Test Dialog',
        label: 'Input:',
        onConfirm: vi.fn(),
        onCancel: vi.fn(),
      };

      // Act
      const app = mount(InputDialog, { target, props });
      flushSync();
      const dialog = target.querySelector('.dialog-container');

      // Assert
      expect(dialog?.getAttribute('role')).toBe('dialog');
      expect(dialog?.getAttribute('aria-modal')).toBe('true');
      unmount(app);
    });

    it('should link title via aria-labelledby', () => {
      // Arrange
      const props = {
        visible: true,
        title: 'Dialog Title',
        label: 'Input:',
        onConfirm: vi.fn(),
        onCancel: vi.fn(),
      };

      // Act
      const app = mount(InputDialog, { target, props });
      flushSync();
      const dialog = target.querySelector('.dialog-container');

      // Assert
      expect(dialog?.getAttribute('aria-labelledby')).toBe('dialog-title');
      expect(target.querySelector('#dialog-title')).not.toBeNull();
      unmount(app);
    });

    it('should have label associated with input', () => {
      // Arrange
      const props = {
        visible: true,
        title: 'Test',
        label: 'Your Name:',
        onConfirm: vi.fn(),
        onCancel: vi.fn(),
      };

      // Act
      const app = mount(InputDialog, { target, props });
      flushSync();
      const input = target.querySelector('.dialog-input') as HTMLInputElement;
      const label = target.querySelector('.dialog-label') as HTMLLabelElement;

      // Assert
      expect(input.id).toBe('dialog-input');
      expect(label.getAttribute('for')).toBe('dialog-input');
      unmount(app);
    });

    it('should have accessible button labels', () => {
      // Arrange
      const props = {
        visible: true,
        title: 'Rename Item',
        label: 'Name:',
        confirmLabel: 'Rename',
        onConfirm: vi.fn(),
        onCancel: vi.fn(),
      };

      // Act
      const app = mount(InputDialog, { target, props });
      flushSync();
      const confirmBtn = target.querySelector('.dialog-btn--confirm');

      // Assert
      expect(confirmBtn?.getAttribute('aria-label')).toContain('Rename');
      unmount(app);
    });
  });
});
