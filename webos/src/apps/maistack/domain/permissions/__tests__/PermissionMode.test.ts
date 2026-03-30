import { describe, it, expect } from 'vitest';
import {
  PERMISSION_MODES,
  getCliFlags,
  getDefaultMode,
  getNextMode,
  getPlanModePrompt,
  getExitPlanModePrompt,
  needsPlanModeTransition,
  normalizePermissionMode,
  type PermissionModeId,
} from '../PermissionMode';

describe('PERMISSION_MODES', () => {
  it('has exactly 4 entries matching the click cycle', () => {
    expect(PERMISSION_MODES).toHaveLength(4);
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

  it('contains exactly bypass, acceptEdits, plan, default — in that order', () => {
    const ids = PERMISSION_MODES.map((m) => m.id);
    expect(ids).toEqual(['bypass', 'acceptEdits', 'plan', 'default']);
  });
});

describe('getCliFlags', () => {
  it('returns --dangerously-skip-permissions for bypass mode', () => {
    expect(getCliFlags('bypass')).toEqual(['--dangerously-skip-permissions']);
  });

  it('returns --permission-mode acceptEdits for acceptEdits mode', () => {
    expect(getCliFlags('acceptEdits')).toEqual(['--permission-mode', 'acceptEdits']);
  });

  it('returns --permission-mode default for plan mode', () => {
    expect(getCliFlags('plan')).toEqual(['--permission-mode', 'default']);
  });

  it('returns --permission-mode default for default (ask) mode', () => {
    expect(getCliFlags('default')).toEqual(['--permission-mode', 'default']);
  });

  it('returns safe fallback (default flags) for unknown mode', () => {
    expect(getCliFlags('unknown-mode')).toEqual(['--permission-mode', 'default']);
  });

  it('returns safe fallback (default flags) for legacy ask mode', () => {
    expect(getCliFlags('ask')).toEqual(['--permission-mode', 'default']);
  });

  it('returns safe fallback (default flags) for legacy deny mode', () => {
    expect(getCliFlags('deny')).toEqual(['--permission-mode', 'default']);
  });

  it('returns safe fallback (default flags) for empty string', () => {
    expect(getCliFlags('')).toEqual(['--permission-mode', 'default']);
  });
});

describe('getDefaultMode', () => {
  it('returns default for safe startup', () => {
    const defaultMode: PermissionModeId = getDefaultMode();
    expect(defaultMode).toBe('default');
  });

  it('default mode produces the standard permission-mode default flag', () => {
    const flags = getCliFlags(getDefaultMode());
    expect(flags).toEqual(['--permission-mode', 'default']);
  });
});

describe('normalizePermissionMode', () => {
  it('keeps supported modes unchanged', () => {
    expect(normalizePermissionMode('bypass')).toBe('bypass');
    expect(normalizePermissionMode('acceptEdits')).toBe('acceptEdits');
    expect(normalizePermissionMode('plan')).toBe('plan');
    expect(normalizePermissionMode('default')).toBe('default');
  });

  it('maps legacy ask and deny values to default', () => {
    expect(normalizePermissionMode('ask')).toBe('default');
    expect(normalizePermissionMode('deny')).toBe('default');
  });

  it('maps unknown and empty values to default', () => {
    expect(normalizePermissionMode('unknown-mode')).toBe('default');
    expect(normalizePermissionMode('')).toBe('default');
    expect(normalizePermissionMode(undefined)).toBe('default');
    expect(normalizePermissionMode(null)).toBe('default');
  });
});

describe('getNextMode — 4-mode cycle', () => {
  it('cycles bypass -> acceptEdits', () => {
    expect(getNextMode('bypass')).toBe('acceptEdits');
  });

  it('cycles acceptEdits -> plan', () => {
    expect(getNextMode('acceptEdits')).toBe('plan');
  });

  it('cycles plan -> default', () => {
    expect(getNextMode('plan')).toBe('default');
  });

  it('cycles default -> bypass (wraps around)', () => {
    expect(getNextMode('default')).toBe('bypass');
  });

  it('completes a full 4-mode cycle back to the start', () => {
    let mode: PermissionModeId = 'bypass';
    mode = getNextMode(mode);
    mode = getNextMode(mode);
    mode = getNextMode(mode);
    mode = getNextMode(mode);
    expect(mode).toBe('bypass');
  });
});

describe('getPlanModePrompt', () => {
  it('returns a non-empty string', () => {
    const prompt = getPlanModePrompt();
    expect(typeof prompt).toBe('string');
    expect(prompt.length).toBeGreaterThan(0);
  });

  it('mentions EnterPlanMode', () => {
    expect(getPlanModePrompt()).toContain('EnterPlanMode');
  });
});

describe('getExitPlanModePrompt', () => {
  it('returns a non-empty string', () => {
    const prompt = getExitPlanModePrompt();
    expect(typeof prompt).toBe('string');
    expect(prompt.length).toBeGreaterThan(0);
  });

  it('mentions ExitPlanMode', () => {
    expect(getExitPlanModePrompt()).toContain('ExitPlanMode');
  });
});

describe('needsPlanModeTransition', () => {
  it('returns enter when prev is undefined and current is plan (new session enters plan)', () => {
    expect(needsPlanModeTransition(undefined, 'plan')).toBe('enter');
  });

  it('returns enter when prev is bypass and current is plan', () => {
    expect(needsPlanModeTransition('bypass', 'plan')).toBe('enter');
  });

  it('returns enter when prev is acceptEdits and current is plan', () => {
    expect(needsPlanModeTransition('acceptEdits', 'plan')).toBe('enter');
  });

  it('returns enter when prev is default and current is plan', () => {
    expect(needsPlanModeTransition('default', 'plan')).toBe('enter');
  });

  it('returns exit when prev is plan and current is bypass', () => {
    expect(needsPlanModeTransition('plan', 'bypass')).toBe('exit');
  });

  it('returns exit when prev is plan and current is acceptEdits', () => {
    expect(needsPlanModeTransition('plan', 'acceptEdits')).toBe('exit');
  });

  it('returns exit when prev is plan and current is default', () => {
    expect(needsPlanModeTransition('plan', 'default')).toBe('exit');
  });

  it('returns null when staying in plan mode', () => {
    expect(needsPlanModeTransition('plan', 'plan')).toBeNull();
  });

  it('returns null for non-plan transitions (bypass -> acceptEdits)', () => {
    expect(needsPlanModeTransition('bypass', 'acceptEdits')).toBeNull();
  });

  it('returns null for non-plan transitions (acceptEdits -> bypass)', () => {
    expect(needsPlanModeTransition('acceptEdits', 'bypass')).toBeNull();
  });

  it('returns null for non-plan transitions (bypass -> default)', () => {
    expect(needsPlanModeTransition('bypass', 'default')).toBeNull();
  });
});
