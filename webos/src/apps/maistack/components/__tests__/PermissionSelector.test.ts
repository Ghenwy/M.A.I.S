// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mount, flushSync } from 'svelte';
import PermissionSelector from '../PermissionSelector.svelte';
import { PERMISSION_MODES } from '../../domain/permissions/PermissionMode';
import type { PermissionModeId } from '../../domain/permissions/PermissionMode';

describe('PermissionSelector.svelte', () => {
  let container: HTMLDivElement;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  afterEach(() => {
    container.remove();
    vi.clearAllMocks();
  });

  it('renders 4 options in the select element', () => {
    mount(PermissionSelector, {
      target: container,
      props: { mode: 'bypass' as PermissionModeId, onModeChange: vi.fn() },
    });
    const options = container.querySelectorAll('option');
    expect(options).toHaveLength(4);
    expect(options).toHaveLength(PERMISSION_MODES.length);
  });

  it('displays correct label for each mode', () => {
    mount(PermissionSelector, {
      target: container,
      props: { mode: 'bypass' as PermissionModeId, onModeChange: vi.fn() },
    });
    const options = Array.from(container.querySelectorAll('option'));
    for (const mode of PERMISSION_MODES) {
      const option = options.find((o) => o.getAttribute('value') === mode.id);
      expect(option).toBeTruthy();
      expect(option?.textContent?.trim()).toBe(mode.label);
    }
  });

  it('select element has an accessible aria-label', () => {
    mount(PermissionSelector, {
      target: container,
      props: { mode: 'bypass' as PermissionModeId, onModeChange: vi.fn() },
    });
    const select = container.querySelector('select');
    expect(select).toBeTruthy();
    const label = select?.getAttribute('aria-label');
    expect(label).toBeTruthy();
    expect(label?.length).toBeGreaterThan(0);
  });

  it('calls onModeChange with ask mode on change event', () => {
    const onModeChange = vi.fn();
    mount(PermissionSelector, {
      target: container,
      props: { mode: 'bypass' as PermissionModeId, onModeChange },
    });
    flushSync();
    const select = container.querySelector('select') as HTMLSelectElement;
    expect(select).toBeTruthy();
    select.value = 'ask';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    expect(onModeChange).toHaveBeenCalledWith('ask');
  });

  it('calls onModeChange with deny mode on change event', () => {
    const onModeChange = vi.fn();
    mount(PermissionSelector, {
      target: container,
      props: { mode: 'bypass' as PermissionModeId, onModeChange },
    });
    flushSync();
    const select = container.querySelector('select') as HTMLSelectElement;
    expect(select).toBeTruthy();
    select.value = 'deny';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    expect(onModeChange).toHaveBeenCalledWith('deny');
  });

  it('uses a native select element (keyboard accessible by default)', () => {
    mount(PermissionSelector, {
      target: container,
      props: { mode: 'plan' as PermissionModeId, onModeChange: vi.fn() },
    });
    const select = container.querySelector('select');
    expect(select).toBeTruthy();
    expect(select?.tagName.toLowerCase()).toBe('select');
  });

  it('wraps select in a container div with perm-selector class', () => {
    mount(PermissionSelector, {
      target: container,
      props: { mode: 'ask' as PermissionModeId, onModeChange: vi.fn() },
    });
    const wrapper = container.querySelector('.perm-selector');
    expect(wrapper).toBeTruthy();
  });
});
