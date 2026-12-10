import { describe, it, expect } from 'vitest';
import { resolveForkAvailability } from '../ForkAvailability';
import { TabManager } from '../TabManager';

describe('resolveForkAvailability', () => {
  it('should allow a fork when there is room and no session is loading', () => {
    const availability = resolveForkAvailability({ tabCount: 1, sessionLoading: false });

    expect(availability.allowed).toBe(true);
    expect(availability.hint).toBe('Fork conversation (max 3 tabs)');
  });

  it('should block a fork while a session is being created or restored', () => {
    const availability = resolveForkAvailability({ tabCount: 1, sessionLoading: true });

    expect(availability.allowed).toBe(false);
    expect(availability.hint).toBe('Loading session...');
  });

  it('should block a fork once the tab limit is reached', () => {
    const availability = resolveForkAvailability({ tabCount: TabManager.MAX_TABS, sessionLoading: false });

    expect(availability.allowed).toBe(false);
    expect(availability.hint).toBe('Maximum tabs reached (3)');
  });

  it('should report the tab limit over the loading state when both apply', () => {
    const availability = resolveForkAvailability({ tabCount: TabManager.MAX_TABS, sessionLoading: true });

    expect(availability.allowed).toBe(false);
    expect(availability.hint).toBe('Maximum tabs reached (3)');
  });
});
