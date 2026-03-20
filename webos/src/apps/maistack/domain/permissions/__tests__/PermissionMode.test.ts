import { describe, it, expect } from 'vitest';
import {
  PERMISSION_MODES,
  getCliFlags,
  getDefaultMode,
  getNextMode,
  type PermissionModeId,
} from '../PermissionMode';

describe('PERMISSION_MODES', () => {
  it('has exactly 3 entries matching Shift+Tab cycle', () => {
    expect(PERMISSION_MODES).toHaveLength(3);
  });

  it('each mode has id, label, description, icon, and indicator properties', () => {
    for (const mode of PERMISSION_MODES) {
      expect(typeof mode.id).toBe('string');
      expect(typeof mode.label).toBe('string');
      expect(typeof mode.description).toBe('string');
      expect(typeof mode.icon).toBe('string');
      expect(typeof mode.indicator).toBe('string');
      expect(mode.id.length).toBeGreaterThan(0);
      expect(mode.label.length).toBeGreaterThan(0);
      expect(mode.description.length).toBeGreaterThan(0);
      expect(mode.icon.length).toBeGreaterThan(0);
      expect(mode.indicator.length).toBeGreaterThan(0);
    }
  });

  it('contains exactly bypass, acceptEdits, plan — in that order', () => {
    const ids = PERMISSION_MODES.map((m) => m.id);
    expect(ids).toEqual(['bypass', 'acceptEdits', 'plan']);
  });
});

describe('getCliFlags', () => {
  it('returns --dangerously-skip-permissions for bypass mode', () => {
    expect(getCliFlags('bypass')).toEqual(['--dangerously-skip-permissions']);
  });

  it('returns --permission-mode acceptEdits for acceptEdits mode', () => {
    expect(getCliFlags('acceptEdits')).toEqual(['--permission-mode', 'acceptEdits']);
  });

  it('returns --permission-mode plan for plan mode', () => {
    expect(getCliFlags('plan')).toEqual(['--permission-mode', 'plan']);
  });

  it('returns safe fallback (bypass flags) for unknown mode', () => {
    expect(getCliFlags('unknown-mode')).toEqual(['--dangerously-skip-permissions']);
  });

  it('returns safe fallback (bypass flags) for legacy ask mode', () => {
    expect(getCliFlags('ask')).toEqual(['--dangerously-skip-permissions']);
  });

  it('returns safe fallback (bypass flags) for legacy deny mode', () => {
    expect(getCliFlags('deny')).toEqual(['--dangerously-skip-permissions']);
  });

  it('returns safe fallback (bypass flags) for empty string', () => {
    expect(getCliFlags('')).toEqual(['--dangerously-skip-permissions']);
  });
});

describe('getDefaultMode', () => {
  it('returns bypass for backward compatibility', () => {
    const defaultMode: PermissionModeId = getDefaultMode();
    expect(defaultMode).toBe('bypass');
  });

  it('default mode produces --dangerously-skip-permissions flag', () => {
    const flags = getCliFlags(getDefaultMode());
    expect(flags).toContain('--dangerously-skip-permissions');
  });
});

describe('getNextMode', () => {
  it('cycles bypass -> acceptEdits', () => {
    expect(getNextMode('bypass')).toBe('acceptEdits');
  });

  it('cycles acceptEdits -> plan', () => {
    expect(getNextMode('acceptEdits')).toBe('plan');
  });

  it('cycles plan -> bypass (wraps around)', () => {
    expect(getNextMode('plan')).toBe('bypass');
  });

  it('completes a full cycle back to the start', () => {
    let mode: PermissionModeId = 'bypass';
    mode = getNextMode(mode);
    mode = getNextMode(mode);
    mode = getNextMode(mode);
    expect(mode).toBe('bypass');
  });
});
