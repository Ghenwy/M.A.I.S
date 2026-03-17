import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import PermissionSelector from '../PermissionSelector.svelte';
import { PERMISSION_MODES } from '../../domain/permissions/PermissionMode';
import type { PermissionModeId } from '../../domain/permissions/PermissionMode';

describe('PermissionSelector', () => {
  it('renders 4 options in the select element', () => {
    const { container } = render(PermissionSelector, {
      props: { mode: 'bypass' as PermissionModeId, onModeChange: vi.fn() },
    });
    const options = container.querySelectorAll('option');
    expect(options).toHaveLength(PERMISSION_MODES.length);
    expect(options).toHaveLength(4);
  });

  it('displays correct label for each mode', () => {
    const { container } = render(PermissionSelector, {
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
    const { container } = render(PermissionSelector, {
      props: { mode: 'bypass' as PermissionModeId, onModeChange: vi.fn() },
    });
    const select = container.querySelector('select');
    expect(select).toBeTruthy();
    expect(select?.getAttribute('aria-label')).toBeTruthy();
  });

  it('calls onModeChange with new mode value on change', async () => {
    const onModeChange = vi.fn();
    const { container } = render(PermissionSelector, {
      props: { mode: 'bypass' as PermissionModeId, onModeChange },
    });
    const select = container.querySelector('select') as HTMLSelectElement;
    expect(select).toBeTruthy();
    await fireEvent.change(select, { target: { value: 'ask' } });
    expect(onModeChange).toHaveBeenCalledWith('ask');
  });

  it('calls onModeChange with deny mode on selection', async () => {
    const onModeChange = vi.fn();
    const { container } = render(PermissionSelector, {
      props: { mode: 'bypass' as PermissionModeId, onModeChange },
    });
    const select = container.querySelector('select') as HTMLSelectElement;
    await fireEvent.change(select, { target: { value: 'deny' } });
    expect(onModeChange).toHaveBeenCalledWith('deny');
  });

  it('select is a native element (keyboard accessible by default)', () => {
    const { container } = render(PermissionSelector, {
      props: { mode: 'plan' as PermissionModeId, onModeChange: vi.fn() },
    });
    const select = container.querySelector('select');
    expect(select).toBeTruthy();
    expect(select?.tagName.toLowerCase()).toBe('select');
  });
});
