// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mount, unmount, flushSync } from 'svelte';
import Toast from '../Toast.svelte';

describe('Toast', () => {
  let target: HTMLDivElement;

  beforeEach(() => {
    target = document.createElement('div');
    document.body.appendChild(target);
    vi.useFakeTimers();
  });

  afterEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  describe('render with required props', () => {
    it('should render toast with title and message', () => {
      // Arrange
      const props = {
        id: 't1',
        title: 'Success',
        message: 'Operation completed',
        type: 'success' as const,
      };

      // Act
      mount(Toast, { target, props });
      flushSync();

      // Assert
      expect(target.textContent).toContain('Success');
      expect(target.textContent).toContain('Operation completed');
      expect(target.querySelector('[role="alert"]')).not.toBeNull();
    });

    it('should apply correct type color via CSS variable', () => {
      // Arrange
      const props = {
        id: 't2',
        title: 'Error',
        message: 'Something went wrong',
        type: 'error' as const,
      };

      // Act
      const app = mount(Toast, { target, props });
      flushSync();
      const toast = target.querySelector('.toast') as HTMLElement;

      // Assert
      const style = toast.getAttribute('style');
      expect(style).toContain('--toast-accent');
      unmount(app);
    });

    it('should not render message if empty', () => {
      // Arrange
      const props = {
        id: 't3',
        title: 'Info',
        message: '',
        type: 'info' as const,
      };

      // Act
      const app = mount(Toast, { target, props });
      flushSync();

      // Assert
      expect(target.querySelector('.toast-message')).toBeNull();
      unmount(app);
    });
  });

  describe('conditional rendering', () => {
    it('should show visible class on mount', () => {
      // Arrange
      const props = {
        id: 't4',
        title: 'Test',
        message: 'msg',
        type: 'warning' as const,
      };

      // Act
      const app = mount(Toast, { target, props });
      flushSync();
      const toast = target.querySelector('.toast');

      // Assert
      expect(toast?.classList.contains('visible')).toBe(true);
      unmount(app);
    });

    it('should remove visible class when dismissed', () => {
      // Arrange
      const ondismiss = vi.fn();
      const props = {
        id: 't5',
        title: 'Test',
        message: 'msg',
        type: 'info' as const,
        ondismiss,
      };
      const app = mount(Toast, { target, props });
      flushSync();

      // Act
      const closeBtn = target.querySelector('.toast-close') as HTMLButtonElement;
      closeBtn.click();
      flushSync();

      // Assert
      const toast = target.querySelector('.toast');
      expect(toast?.classList.contains('visible')).toBe(false);
      unmount(app);
    });
  });

  describe('timer and auto-dismiss', () => {
    it('should auto-dismiss after duration', async () => {
      // Arrange
      const ondismiss = vi.fn();
      const duration = 3000;
      const props = {
        id: 't6',
        title: 'Auto',
        message: 'Will dismiss',
        type: 'success' as const,
        duration,
        ondismiss,
      };

      // Act
      mount(Toast, { target, props });
      flushSync();
      await vi.advanceTimersByTimeAsync(duration + 300);

      // Assert
      expect(ondismiss).toHaveBeenCalledWith('t6');
    });

    it('should not auto-dismiss if duration is 0', async () => {
      // Arrange
      const ondismiss = vi.fn();
      const props = {
        id: 't7',
        title: 'No Auto',
        message: 'msg',
        type: 'info' as const,
        duration: 0,
        ondismiss,
      };

      // Act
      mount(Toast, { target, props });
      flushSync();
      await vi.advanceTimersByTimeAsync(5000);

      // Assert
      expect(ondismiss).not.toHaveBeenCalled();
    });

    it('should clear timer on mouse enter and restart on mouse leave', async () => {
      // Arrange
      const ondismiss = vi.fn();
      const duration = 2000;
      const props = {
        id: 't8',
        title: 'Hover',
        message: 'msg',
        type: 'warning' as const,
        duration,
        ondismiss,
      };
      const app = mount(Toast, { target, props });
      flushSync();

      // Act — enter at 500ms, timer should be paused
      await vi.advanceTimersByTimeAsync(500);
      const toast = target.querySelector('.toast') as HTMLElement;
      toast.dispatchEvent(new MouseEvent('mouseenter'));
      await vi.advanceTimersByTimeAsync(2500);

      // Assert — should not have dismissed while hovering
      expect(ondismiss).not.toHaveBeenCalled();

      // Act — leave, timer restarts
      toast.dispatchEvent(new MouseEvent('mouseleave'));
      await vi.advanceTimersByTimeAsync(duration + 300);

      // Assert
      expect(ondismiss).toHaveBeenCalledWith('t8');
      unmount(app);
    });
  });

  describe('actions rendering', () => {
    it('should render action buttons when actions are provided', () => {
      // Arrange
      const actions = [
        { label: 'Retry', action: 'retry' },
        { label: 'Dismiss', action: 'dismiss' },
      ];
      const props = {
        id: 't9',
        title: 'Failed',
        message: 'Retry operation',
        type: 'error' as const,
        actions,
      };

      // Act
      const app = mount(Toast, { target, props });
      flushSync();

      // Assert
      const buttons = target.querySelectorAll('.toast-action-btn');
      expect(buttons).toHaveLength(2);
      expect(buttons[0].textContent).toBe('Retry');
      expect(buttons[1].textContent).toBe('Dismiss');
      unmount(app);
    });

    it('should call onaction callback when action button clicked', () => {
      // Arrange
      const onaction = vi.fn();
      const actions = [{ label: 'Undo', action: 'undo' }];
      const props = {
        id: 't10',
        title: 'Deleted',
        message: 'msg',
        type: 'warning' as const,
        actions,
        onaction,
      };

      // Act
      const app = mount(Toast, { target, props });
      flushSync();
      const btn = target.querySelector('.toast-action-btn') as HTMLButtonElement;
      btn.click();
      flushSync();

      // Assert
      expect(onaction).toHaveBeenCalledWith('t10', 'undo');
      unmount(app);
    });
  });

  describe('accessibility attributes', () => {
    it('should have alert role and polite aria-live', () => {
      // Arrange
      const props = {
        id: 't11',
        title: 'A11y Test',
        message: 'msg',
        type: 'info' as const,
      };

      // Act
      const app = mount(Toast, { target, props });
      flushSync();
      const toast = target.querySelector('.toast');

      // Assert
      expect(toast?.getAttribute('role')).toBe('alert');
      expect(toast?.getAttribute('aria-live')).toBe('polite');
      unmount(app);
    });

    it('should have accessible close button label', () => {
      // Arrange
      const props = {
        id: 't12',
        title: 'Close Test',
        message: 'msg',
        type: 'info' as const,
      };

      // Act
      const app = mount(Toast, { target, props });
      flushSync();
      const closeBtn = target.querySelector('.toast-close');

      // Assert
      expect(closeBtn?.getAttribute('aria-label')).toBe('Dismiss');
      unmount(app);
    });

    it('should have accessible action button labels', () => {
      // Arrange
      const actions = [{ label: 'Retry', action: 'retry' }];
      const props = {
        id: 't13',
        title: 'Test Title',
        message: 'msg',
        type: 'info' as const,
        actions,
      };

      // Act
      const app = mount(Toast, { target, props });
      flushSync();
      const btn = target.querySelector('.toast-action-btn');

      // Assert
      expect(btn?.getAttribute('aria-label')).toContain('Retry');
      expect(btn?.getAttribute('aria-label')).toContain('Test Title');
      unmount(app);
    });
  });

  describe('dismiss callback', () => {
    it('should call ondismiss when close button clicked', async () => {
      // Arrange
      const ondismiss = vi.fn();
      const props = {
        id: 't14',
        title: 'Dismiss Test',
        message: 'msg',
        type: 'info' as const,
        ondismiss,
      };

      // Act
      const app = mount(Toast, { target, props });
      flushSync();
      const closeBtn = target.querySelector('.toast-close') as HTMLButtonElement;
      closeBtn.click();
      await vi.advanceTimersByTimeAsync(300);

      // Assert
      expect(ondismiss).toHaveBeenCalledWith('t14');
      unmount(app);
    });
  });
});
