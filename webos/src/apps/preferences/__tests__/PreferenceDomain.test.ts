import { describe, it, expect } from 'vitest';
import {
  formatBytes,
  buildSystemInfoSection,
  buildWebOSInfoSection,
  buildThemeDisplay,
  buildDockPositionDisplay,
  type SystemInfo,
} from '../domain/types';
import { PreferenceMapper } from '../domain/PreferenceMapper';

function expectDefined<T>(value: T | undefined, label: string): T {
  expect(value, `${label} should be defined`).toBeDefined();
  return value as T;
}

const BASE_SYSTEM_INFO: SystemInfo = {
  hostname: 'test-host',
  platform: 'linux',
  arch: 'x64',
  release: '6.8.0',
  user: 'eco-user',
  homeDir: '/home/eco-user',
  cpuCores: 4,
  totalMemory: 8_589_934_592, // 8 GB in bytes
};

// ---------------------------------------------------------------------------
// formatBytes
// ---------------------------------------------------------------------------
describe('formatBytes', () => {
  it('should convert 1 GB to "1 GB"', () => {
    // Arrange
    const bytes = 1_073_741_824;
    // Act
    const result = formatBytes(bytes);
    // Assert
    expect(result).toBe('1 GB');
  });

  it('should convert 8 GB to "8 GB"', () => {
    // Arrange
    const bytes = 8_589_934_592;
    // Act
    const result = formatBytes(bytes);
    // Assert
    expect(result).toBe('8 GB');
  });

  it('should round down fractional GB values', () => {
    // Arrange: 1.5 GB — Math.round should give 2 GB
    const bytes = 1_610_612_736; // 1.5 * 1024^3
    // Act
    const result = formatBytes(bytes);
    // Assert
    expect(result).toBe('2 GB');
  });

  it('should return "0 GB" for zero bytes', () => {
    // Act
    const result = formatBytes(0);
    // Assert
    expect(result).toBe('0 GB');
  });
});

// ---------------------------------------------------------------------------
// buildSystemInfoSection
// ---------------------------------------------------------------------------
describe('buildSystemInfoSection', () => {
  it('should return a section titled "System"', () => {
    // Act
    const section = buildSystemInfoSection(BASE_SYSTEM_INFO);
    // Assert
    expect(section.title).toBe('System');
  });

  it('should format User row as "user@hostname"', () => {
    // Act
    const section = buildSystemInfoSection(BASE_SYSTEM_INFO);
    const userRow = section.rows.find((r) => r.label === 'User');
    // Assert
    expect(expectDefined(userRow, 'user row').value).toBe('eco-user@test-host');
  });

  it('should format Platform row as "platform / arch"', () => {
    // Act
    const section = buildSystemInfoSection(BASE_SYSTEM_INFO);
    const platformRow = section.rows.find((r) => r.label === 'Platform');
    // Assert
    expect(expectDefined(platformRow, 'platform row').value).toBe('linux / x64');
  });

  it('should set Kernel row to release string', () => {
    // Act
    const section = buildSystemInfoSection(BASE_SYSTEM_INFO);
    const kernelRow = section.rows.find((r) => r.label === 'Kernel');
    // Assert
    expect(expectDefined(kernelRow, 'kernel row').value).toBe('6.8.0');
  });

  it('should format CPU cores as string', () => {
    // Act
    const section = buildSystemInfoSection(BASE_SYSTEM_INFO);
    const cpuRow = section.rows.find((r) => r.label === 'CPU cores');
    // Assert
    expect(expectDefined(cpuRow, 'cpu row').value).toBe('4');
  });

  it('should format RAM using formatBytes', () => {
    // Act
    const section = buildSystemInfoSection(BASE_SYSTEM_INFO);
    const ramRow = section.rows.find((r) => r.label === 'RAM');
    // Assert
    expect(expectDefined(ramRow, 'ram row').value).toBe('8 GB');
  });

  it('should set Home row with mono: true', () => {
    // Act
    const section = buildSystemInfoSection(BASE_SYSTEM_INFO);
    const homeRow = section.rows.find((r) => r.label === 'Home');
    // Assert
    const row = expectDefined(homeRow, 'home row');
    expect(row.value).toBe('/home/eco-user');
    expect(row.mono).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// buildWebOSInfoSection
// ---------------------------------------------------------------------------
describe('buildWebOSInfoSection', () => {
  it('should return a section titled "MAIS WebOS"', () => {
    // Act
    const section = buildWebOSInfoSection();
    // Assert
    expect(section.title).toBe('MAIS WebOS');
  });

  it('should include Version row with value "1.0.0"', () => {
    // Act
    const section = buildWebOSInfoSection();
    const versionRow = section.rows.find((r) => r.label === 'Version');
    // Assert
    expect(expectDefined(versionRow, 'version row').value).toBe('1.0.0');
  });

  it('should include a Stack row mentioning Svelte 5', () => {
    // Act
    const section = buildWebOSInfoSection();
    const stackRow = section.rows.find((r) => r.label === 'Stack');
    // Assert
    expect(expectDefined(stackRow, 'stack row').value).toContain('Svelte 5');
  });

  it('should include User data row with mono: true', () => {
    // Act
    const section = buildWebOSInfoSection();
    const dataRow = section.rows.find((r) => r.label === 'User data');
    // Assert
    expect(expectDefined(dataRow, 'data row').mono).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// buildThemeDisplay
// ---------------------------------------------------------------------------
describe('buildThemeDisplay', () => {
  it('should mark light as selected when currentMode is light', () => {
    // Act
    const themes = buildThemeDisplay('light');
    const light = expectDefined(themes.find((t) => t.mode === 'light'), 'light theme');
    const dark = expectDefined(themes.find((t) => t.mode === 'dark'), 'dark theme');
    // Assert
    expect(light.selected).toBe(true);
    expect(dark.selected).toBe(false);
  });

  it('should mark dark as selected when currentMode is dark', () => {
    // Act
    const themes = buildThemeDisplay('dark');
    const light = expectDefined(themes.find((t) => t.mode === 'light'), 'light theme');
    const dark = expectDefined(themes.find((t) => t.mode === 'dark'), 'dark theme');
    // Assert
    expect(dark.selected).toBe(true);
    expect(light.selected).toBe(false);
  });

  it('should always return exactly 2 entries', () => {
    // Act
    const themes = buildThemeDisplay('light');
    // Assert
    expect(themes).toHaveLength(2);
  });

  it('should assign correct label strings', () => {
    // Act
    const themes = buildThemeDisplay('dark');
    // Assert
    expect(expectDefined(themes.find((t) => t.mode === 'light'), 'light theme').label).toBe('Light');
    expect(expectDefined(themes.find((t) => t.mode === 'dark'), 'dark theme').label).toBe('Dark');
  });
});

// ---------------------------------------------------------------------------
// buildDockPositionDisplay
// ---------------------------------------------------------------------------
describe('buildDockPositionDisplay', () => {
  it('should mark bottom as selected when currentPos is bottom', () => {
    // Act
    const positions = buildDockPositionDisplay('bottom');
    // Assert
    expect(expectDefined(positions.find((p) => p.position === 'bottom'), 'bottom position').selected).toBe(true);
    expect(expectDefined(positions.find((p) => p.position === 'left'), 'left position').selected).toBe(false);
    expect(expectDefined(positions.find((p) => p.position === 'right'), 'right position').selected).toBe(false);
  });

  it('should mark left as selected when currentPos is left', () => {
    // Act
    const positions = buildDockPositionDisplay('left');
    // Assert
    expect(expectDefined(positions.find((p) => p.position === 'left'), 'left position').selected).toBe(true);
    expect(expectDefined(positions.find((p) => p.position === 'bottom'), 'bottom position').selected).toBe(false);
  });

  it('should mark right as selected when currentPos is right', () => {
    // Act
    const positions = buildDockPositionDisplay('right');
    // Assert
    expect(expectDefined(positions.find((p) => p.position === 'right'), 'right position').selected).toBe(true);
    expect(expectDefined(positions.find((p) => p.position === 'bottom'), 'bottom position').selected).toBe(false);
  });

  it('should always return exactly 3 entries', () => {
    // Act
    const positions = buildDockPositionDisplay('bottom');
    // Assert
    expect(positions).toHaveLength(3);
  });

  it('should assign correct label strings', () => {
    // Act
    const positions = buildDockPositionDisplay('right');
    // Assert
    expect(expectDefined(positions.find((p) => p.position === 'bottom'), 'bottom position').label).toBe('Bottom');
    expect(expectDefined(positions.find((p) => p.position === 'left'), 'left position').label).toBe('Left');
    expect(expectDefined(positions.find((p) => p.position === 'right'), 'right position').label).toBe('Right');
  });
});

// ---------------------------------------------------------------------------
// PreferenceMapper
// ---------------------------------------------------------------------------
describe('PreferenceMapper', () => {
  describe('mapSystemInfo', () => {
    it('should return a loading placeholder when info is null', () => {
      // Act
      const sections = PreferenceMapper.mapSystemInfo(null);
      // Assert
      expect(sections).toHaveLength(1);
      expect(sections[0].title).toBe('System');
      expect(sections[0].rows[0].label).toBe('Status');
      expect(sections[0].rows[0].value).toContain('Loading');
    });

    it('should return 2 sections when info is provided', () => {
      // Act
      const sections = PreferenceMapper.mapSystemInfo(BASE_SYSTEM_INFO);
      // Assert
      expect(sections).toHaveLength(2);
      expect(sections[0].title).toBe('System');
      expect(sections[1].title).toBe('MAIS WebOS');
    });

    it('should include formatted user row in system section', () => {
      // Act
      const sections = PreferenceMapper.mapSystemInfo(BASE_SYSTEM_INFO);
      const userRow = sections[0].rows.find((r) => r.label === 'User');
      // Assert
      expect(expectDefined(userRow, 'user row').value).toBe('eco-user@test-host');
    });
  });

  describe('mapThemes', () => {
    it('should delegate to buildThemeDisplay correctly for light', () => {
      // Act
      const themes = PreferenceMapper.mapThemes('light');
      // Assert
      expect(expectDefined(themes.find((t) => t.mode === 'light'), 'light theme').selected).toBe(true);
      expect(expectDefined(themes.find((t) => t.mode === 'dark'), 'dark theme').selected).toBe(false);
    });

    it('should delegate to buildThemeDisplay correctly for dark', () => {
      // Act
      const themes = PreferenceMapper.mapThemes('dark');
      // Assert
      expect(expectDefined(themes.find((t) => t.mode === 'dark'), 'dark theme').selected).toBe(true);
    });
  });

  describe('mapDockPositions', () => {
    it('should return 3 positions with correct selection for bottom', () => {
      // Act
      const positions = PreferenceMapper.mapDockPositions('bottom');
      // Assert
      expect(positions).toHaveLength(3);
      expect(expectDefined(positions.find((p) => p.position === 'bottom'), 'bottom position').selected).toBe(true);
    });

    it('should return correct selection for left', () => {
      // Act
      const positions = PreferenceMapper.mapDockPositions('left');
      // Assert
      expect(expectDefined(positions.find((p) => p.position === 'left'), 'left position').selected).toBe(true);
      expect(expectDefined(positions.find((p) => p.position === 'bottom'), 'bottom position').selected).toBe(false);
    });
  });

  describe('mapFontSize', () => {
    it('should return preference object with correct value and bounds', () => {
      // Act
      const pref = PreferenceMapper.mapFontSize(14);
      // Assert
      expect(pref.value).toBe(14);
      expect(pref.min).toBe(11);
      expect(pref.max).toBe(18);
      expect(pref.step).toBe(1);
    });

    it('should preserve any valid font size value', () => {
      // Act
      const pref = PreferenceMapper.mapFontSize(11);
      // Assert
      expect(pref.value).toBe(11);
    });
  });

  describe('mapSound', () => {
    it('should return defaults when enabled and volume are undefined', () => {
      // Act
      const pref = PreferenceMapper.mapSound(undefined, undefined);
      // Assert
      expect(pref.enabled).toBe(true);
      expect(pref.volume).toBe(50);
      expect(pref.min).toBe(0);
      expect(pref.max).toBe(100);
      expect(pref.step).toBe(1);
    });

    it('should use provided enabled=false correctly', () => {
      // Act
      const pref = PreferenceMapper.mapSound(false, 75);
      // Assert
      expect(pref.enabled).toBe(false);
      expect(pref.volume).toBe(75);
    });

    it('should use provided enabled=true and volume=0', () => {
      // Act
      const pref = PreferenceMapper.mapSound(true, 0);
      // Assert
      expect(pref.enabled).toBe(true);
      expect(pref.volume).toBe(0);
    });
  });

  describe('formatBytes', () => {
    it('should delegate to the module-level formatBytes and return GB string', () => {
      // Act
      const result = PreferenceMapper.formatBytes(2_147_483_648); // 2 GB
      // Assert
      expect(result).toBe('2 GB');
    });

    it('should return "0 GB" for zero bytes', () => {
      // Act
      const result = PreferenceMapper.formatBytes(0);
      // Assert
      expect(result).toBe('0 GB');
    });
  });
});
