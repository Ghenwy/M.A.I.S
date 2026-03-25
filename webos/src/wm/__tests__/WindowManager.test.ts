// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { EventBus } from '../../ipc/types';

function expectElement<T>(value: T | null): T {
  expect(value).not.toBeNull();
  if (value === null) {
    throw new Error('Expected element to exist');
  }
  return value;
}

beforeEach(() => {
  document.body.innerHTML = '';
});

describe('WindowManager — XSS prevention', () => {
  it('should escape HTML in window title via textContent', async () => {
    const { wm } = await import('../../wm/WindowManager');

    const root = document.createElement('div');
    root.style.width = '1920px';
    root.style.height = '1080px';
    Object.defineProperty(root, 'offsetWidth', { value: 1920 });
    Object.defineProperty(root, 'offsetHeight', { value: 1080 });
    document.body.appendChild(root);

    const bus = {
      emit: vi.fn(),
      on: vi.fn(),
      off: vi.fn(),
    };

    wm.init(root, bus as unknown as EventBus);

    const maliciousTitle = '<img src=x onerror=alert(1)>';
    const windowId = wm.createWindow({
      id: 'test-app',
      name: maliciousTitle,
      version: '1.0.0',
      description: 'Test',
      icon: 'terminal',
      category: 'system',
      entrypoint: 'test',
      windowDefaults: { width: 800, height: 600, resizable: true, centered: true },
      permissions: {},
    });

    const titleEl = expectElement(root.querySelector<HTMLElement>('.os-window-title'));
    // textContent should show the raw string, not interpret as HTML
    expect(titleEl.textContent).toBe(maliciousTitle);
    // innerHTML should NOT contain unescaped angle brackets from the title
    expect(titleEl.innerHTML).not.toContain('<img');

    wm.closeWindow(windowId);
  });
});
