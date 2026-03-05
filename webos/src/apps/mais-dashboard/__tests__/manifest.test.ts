// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { dashboardManifest } from '../manifest';

describe('dashboardManifest', () => {
  it('has correct app id', () => {
    expect(dashboardManifest.id).toBe('mais-dashboard');
  });

  it('has required fields', () => {
    expect(dashboardManifest.name).toBeTruthy();
    expect(dashboardManifest.version).toBe('1.0.0');
    expect(dashboardManifest.icon).toBe('mais-dashboard');
    expect(dashboardManifest.entrypoint).toBeTruthy();
    expect(dashboardManifest.windowDefaults).toBeDefined();
  });

  it('has category system', () => {
    expect(dashboardManifest.category).toBe('system');
  });

  it('requests only read VFS permission', () => {
    expect(dashboardManifest.permissions?.vfs).toBe('read');
  });

  it('requests notifications permission', () => {
    expect(dashboardManifest.permissions?.notifications).toBe(true);
  });

  it('requests correct IPC channels', () => {
    expect(dashboardManifest.permissions?.ipc).toContain('theme:change');
    expect(dashboardManifest.permissions?.ipc).toContain('app:launch');
  });

  it('has sensible window dimensions', () => {
    const wd = dashboardManifest.windowDefaults!;
    expect(wd.width).toBeGreaterThanOrEqual(900);
    expect(wd.height).toBeGreaterThanOrEqual(600);
    expect(wd.minWidth).toBeLessThanOrEqual(wd.width);
    expect(wd.minHeight).toBeLessThanOrEqual(wd.height);
  });

  it('has keywords array', () => {
    expect(Array.isArray(dashboardManifest.keywords)).toBe(true);
    expect(dashboardManifest.keywords!.length).toBeGreaterThan(0);
  });
});
