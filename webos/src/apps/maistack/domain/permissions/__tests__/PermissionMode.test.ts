import { describe, it, expect } from 'vitest';
import {
  PERMISSION_MODES,
  getCliFlags,
  getDefaultMode,
  type PermissionModeId,
} from '../PermissionMode';

describe('PERMISSION_MODES', () => {
  it('has exactly 4 entries', () => {
    expect(PERMISSION_MODES).toHaveLength(4);
  });

  it('each mode has id, label, description, and icon properties', () => {
    for (const mode of PERMISSION_MODES) {
      expect(typeof mode.id).toBe('string');
      expect(typeof mode.label).toBe('string');
      expect(typeof mode.description).toBe('string');
      expect(typeof mode.icon).toBe('string');
      expect(mode.id.length).toBeGreaterThan(0);
      expect(mode.label.length).toBeGreaterThan(0);
      expect(mode.description.length).toBeGreaterThan(0);
      expect(mode.icon.length).toBeGreaterThan(0);
    }
  });

  it('contains all 4 expected mode ids', () => {
    const ids = PERMISSION_MODES.map((m) => m.id);
    expect(ids).toContain('bypass');
    expect(ids).toContain('plan');
    expect(ids).toContain('ask');
    expect(ids).toContain('deny');
  });
});

describe('getCliFlags', () => {
  it('returns --dangerously-skip-permissions for bypass mode', () => {
    expect(getCliFlags('bypass')).toEqual(['--dangerously-skip-permissions']);
  });

  it('returns --allowedTools with read-only tools for plan mode', () => {
    expect(getCliFlags('plan')).toEqual([
      '--allowedTools',
      'Read,Glob,Grep,WebSearch,WebFetch',
    ]);
  });

  it('returns empty array for ask mode (CLI default)', () => {
    expect(getCliFlags('ask')).toEqual([]);
  });

  it('returns --permission-mode deny for deny mode', () => {
    expect(getCliFlags('deny')).toEqual(['--permission-mode', 'deny']);
  });

  it('returns empty array for unknown mode (safe fallback)', () => {
    expect(getCliFlags('unknown-mode')).toEqual([]);
  });

  it('returns empty array for empty string (safe fallback)', () => {
    expect(getCliFlags('')).toEqual([]);
  });
});

describe('getDefaultMode', () => {
  it('returns bypass for backward compatibility', () => {
    const defaultMode: PermissionModeId = getDefaultMode();
    expect(defaultMode).toBe('bypass');
  });

  it('default mode produces the same flag as the previous hardcoded behavior', () => {
    const flags = getCliFlags(getDefaultMode());
    expect(flags).toContain('--dangerously-skip-permissions');
  });
});
