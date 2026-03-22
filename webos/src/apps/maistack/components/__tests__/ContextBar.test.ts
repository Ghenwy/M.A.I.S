import { describe, it, expect } from 'vitest';
import { mount } from 'svelte';
import ContextBar from '../ContextBar.svelte';

describe('ContextBar.svelte', () => {
  it('renders progress bar with correct width percentage', () => {
    const target = document.createElement('div');
    mount(ContextBar, {
      target,
      props: {
        tokens: 50000,
        limit: 200000,
      },
    });

    const fill = target.querySelector('.ctx-fill') as HTMLElement;
    expect(fill).toBeTruthy();
    // 50000 / 200000 = 0.25 = 25%
    // Browser normalizes style.width, so check the value is present
    expect(fill.style.width).toBeTruthy();
    const widthValue = parseFloat(fill.style.width);
    expect(widthValue).toBeCloseTo(25, 0);
  });

  it('applies warning class when ratio > 0.85', () => {
    const target = document.createElement('div');
    mount(ContextBar, {
      target,
      props: {
        tokens: 175000,
        limit: 200000,
      },
    });

    const fill = target.querySelector('.ctx-fill') as HTMLElement;
    expect(fill?.classList.contains('ctx-warning')).toBe(true);
  });

  it('applies critical class when ratio > 0.9', () => {
    const target = document.createElement('div');
    mount(ContextBar, {
      target,
      props: {
        tokens: 190000,
        limit: 200000,
      },
    });

    const fill = target.querySelector('.ctx-fill') as HTMLElement;
    expect(fill?.classList.contains('ctx-critical')).toBe(true);
  });

  it('displays token count label correctly', () => {
    const target = document.createElement('div');
    mount(ContextBar, {
      target,
      props: {
        tokens: 50000,
        limit: 200000,
      },
    });

    const label = target.querySelector('.ctx-label') as HTMLElement;
    expect(label?.textContent).toBe('50.0K / 200.0K');
  });

  it('shows 0/200K when no messages', () => {
    const target = document.createElement('div');
    mount(ContextBar, {
      target,
      props: {
        tokens: 0,
        limit: 200000,
      },
    });

    const label = target.querySelector('.ctx-label') as HTMLElement;
    expect(label?.textContent).toBe('0 / 200.0K');
  });

  it('displays git branch when provided', () => {
    const target = document.createElement('div');
    mount(ContextBar, {
      target,
      props: {
        tokens: 50000,
        limit: 200000,
        gitBranch: 'feature/test',
      },
    });

    const gitEl = target.querySelector('.ctx-git') as HTMLElement;
    expect(gitEl?.textContent).toContain('feature/test');
  });

  it('has proper ARIA attributes for accessibility', () => {
    const target = document.createElement('div');
    mount(ContextBar, {
      target,
      props: {
        tokens: 50000,
        limit: 200000,
      },
    });

    const bar = target.querySelector('[role="meter"]') as HTMLElement;
    expect(bar?.getAttribute('aria-valuenow')).toBe('50000');
    expect(bar?.getAttribute('aria-valuemin')).toBe('0');
    expect(bar?.getAttribute('aria-valuemax')).toBe('200000');
  });
});
