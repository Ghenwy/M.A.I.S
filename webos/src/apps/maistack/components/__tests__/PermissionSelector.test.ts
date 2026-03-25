// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mount, flushSync } from 'svelte';
import PermissionSelector from '../PermissionSelector.svelte';
import { PERMISSION_MODES, getNextMode } from '../../domain/permissions/PermissionMode';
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

  it('renders a button element (not a select)', () => {
    mount(PermissionSelector, {
      target: container,
      props: { mode: 'bypass' as PermissionModeId, onModeChange: vi.fn() },
    });
    const button = container.querySelector('button');
    expect(button).toBeTruthy();
    expect(container.querySelector('select')).toBeNull();
  });

  it('shows indicator text for bypass mode', () => {
    mount(PermissionSelector, {
      target: container,
      props: { mode: 'bypass' as PermissionModeId, onModeChange: vi.fn() },
    });
    const label = container.querySelector('.perm-label');
    expect(label?.textContent?.trim()).toBe('bypass permissions on');
  });

  it('shows indicator text for acceptEdits mode', () => {
    mount(PermissionSelector, {
      target: container,
      props: { mode: 'acceptEdits' as PermissionModeId, onModeChange: vi.fn() },
    });
    const label = container.querySelector('.perm-label');
    expect(label?.textContent?.trim()).toBe('accept edits on');
  });

  it('shows indicator text for plan mode', () => {
    mount(PermissionSelector, {
      target: container,
      props: { mode: 'plan' as PermissionModeId, onModeChange: vi.fn() },
    });
    const label = container.querySelector('.perm-label');
    expect(label?.textContent?.trim()).toBe('plan mode on');
  });

  it('button has accessible aria-label with mode name', () => {
    mount(PermissionSelector, {
      target: container,
      props: { mode: 'bypass' as PermissionModeId, onModeChange: vi.fn() },
    });
    const button = container.querySelector('button');
    const label = button?.getAttribute('aria-label');
    expect(label).toBeTruthy();
    expect(label).toContain('Bypass');
  });

  it('calls onModeChange with next mode on click (bypass -> acceptEdits)', () => {
    const onModeChange = vi.fn();
    mount(PermissionSelector, {
      target: container,
      props: { mode: 'bypass' as PermissionModeId, onModeChange },
    });
    flushSync();
    const button = container.querySelector('button') as HTMLButtonElement;
    expect(button).toBeTruthy();
    button.click();
    expect(onModeChange).toHaveBeenCalledWith('acceptEdits');
  });

  it('calls onModeChange with next mode on click (acceptEdits -> plan)', () => {
    const onModeChange = vi.fn();
    mount(PermissionSelector, {
      target: container,
      props: { mode: 'acceptEdits' as PermissionModeId, onModeChange },
    });
    flushSync();
    const button = container.querySelector('button') as HTMLButtonElement;
    button.click();
    expect(onModeChange).toHaveBeenCalledWith('plan');
  });

  it('calls onModeChange with next mode on click (plan -> default)', () => {
    const onModeChange = vi.fn();
    mount(PermissionSelector, {
      target: container,
      props: { mode: 'plan' as PermissionModeId, onModeChange },
    });
    flushSync();
    const button = container.querySelector('button') as HTMLButtonElement;
    button.click();
    expect(onModeChange).toHaveBeenCalledWith('default');
  });

  it('calls onModeChange with next mode on click (default -> bypass)', () => {
    const onModeChange = vi.fn();
    mount(PermissionSelector, {
      target: container,
      props: { mode: 'default' as PermissionModeId, onModeChange },
    });
    flushSync();
    const button = container.querySelector('button') as HTMLButtonElement;
    button.click();
    expect(onModeChange).toHaveBeenCalledWith('bypass');
  });

  it('shows indicator text for default (ask) mode', () => {
    mount(PermissionSelector, {
      target: container,
      props: { mode: 'default' as PermissionModeId, onModeChange: vi.fn() },
    });
    const label = container.querySelector('.perm-label');
    expect(label?.textContent?.trim()).toBe('ask before execute');
  });

  it('button has accessible aria-label containing Ask for default mode', () => {
    mount(PermissionSelector, {
      target: container,
      props: { mode: 'default' as PermissionModeId, onModeChange: vi.fn() },
    });
    const button = container.querySelector('button');
    expect(button?.getAttribute('aria-label')).toContain('Ask');
  });

  it('has plan class applied when mode is plan', () => {
    mount(PermissionSelector, {
      target: container,
      props: { mode: 'plan' as PermissionModeId, onModeChange: vi.fn() },
    });
    const button = container.querySelector('button');
    expect(button?.classList.contains('plan')).toBe(true);
  });

  it('has ask class applied when mode is default', () => {
    mount(PermissionSelector, {
      target: container,
      props: { mode: 'default' as PermissionModeId, onModeChange: vi.fn() },
    });
    const button = container.querySelector('button');
    expect(button?.classList.contains('ask')).toBe(true);
  });

  it('does not have plan class when mode is bypass', () => {
    mount(PermissionSelector, {
      target: container,
      props: { mode: 'bypass' as PermissionModeId, onModeChange: vi.fn() },
    });
    const button = container.querySelector('button');
    expect(button?.classList.contains('plan')).toBe(false);
  });

  it('does not have ask class when mode is bypass', () => {
    mount(PermissionSelector, {
      target: container,
      props: { mode: 'bypass' as PermissionModeId, onModeChange: vi.fn() },
    });
    const button = container.querySelector('button');
    expect(button?.classList.contains('ask')).toBe(false);
  });

  it('getNextMode cycle covers all 4 PERMISSION_MODES', () => {
    const ids = PERMISSION_MODES.map((m) => m.id);
    expect(ids).toHaveLength(4);
    // verify full cycle reachability
    let mode: PermissionModeId = 'bypass';
    const visited = new Set<string>();
    for (let i = 0; i < 4; i++) {
      visited.add(mode);
      mode = getNextMode(mode);
    }
    expect(visited.size).toBe(4);
    expect(mode).toBe('bypass');
  });
});
