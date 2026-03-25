// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import {
  buildWifiPopover,
  buildVolumePopover,
  buildNotificationsPopover,
  buildUserPopover,
  wireVolumePopover,
} from '../TopPanelPopovers';

function expectElement<T>(value: T | null): T {
  expect(value).not.toBeNull();
  if (value === null) {
    throw new Error('Expected DOM element to exist');
  }
  return value;
}

// Stub AudioService used inside wireVolumePopover
vi.mock('../../services/AudioService', () => ({
  AudioService: {
    setVolume: vi.fn(),
    setEnabled: vi.fn(),
    getEnabled: vi.fn().mockReturnValue(true),
  },
}));

// Stub SettingsService used inside buildVolumePopover
vi.mock('../../services/SettingsService', () => ({
  SettingsService: {
    getSync: vi.fn((key: string) => {
      if (key === 'soundVolume') return 50;
      if (key === 'soundEnabled') return true;
      return undefined;
    }),
  },
}));

describe('buildWifiPopover', () => {
  it('should contain hostname from systemInfo', () => {
    const html = buildWifiPopover({ hostname: 'myhost', platform: 'linux', arch: 'x64', release: '1.0', user: 'me', homeDir: '/home/me', cpuCores: 4, totalMemory: 8000 });
    expect(html).toContain('myhost');
  });

  it('should handle null systemInfo gracefully', () => {
    const html = buildWifiPopover(null);
    expect(html).toContain('unknown');
  });

  it('should escape XSS in hostname', () => {
    const html = buildWifiPopover({ hostname: '<script>bad</script>', platform: 'linux', arch: 'x64', release: '1.0', user: 'me', homeDir: '/home/me', cpuCores: 4, totalMemory: 8000 });
    expect(html).not.toContain('<script>');
  });
});

describe('buildVolumePopover', () => {
  it('should contain a range input', () => {
    const html = buildVolumePopover();
    expect(html).toContain('type="range"');
  });

  it('should contain the volume value', () => {
    const html = buildVolumePopover();
    expect(html).toContain('50');
  });

  it('should contain Mute button when sound is enabled', () => {
    const html = buildVolumePopover();
    expect(html).toContain('Mute');
  });
});

describe('buildNotificationsPopover', () => {
  it('should contain the provided bellIconSvg', () => {
    const html = buildNotificationsPopover('<svg>bell</svg>');
    expect(html).toContain('<svg>bell</svg>');
  });

  it('should show no notifications message', () => {
    const html = buildNotificationsPopover('');
    expect(html).toContain('No notifications');
  });
});

describe('buildUserPopover', () => {
  it('should display the username', () => {
    const html = buildUserPopover({ hostname: 'host', platform: 'linux', arch: 'x64', release: '1.0', user: 'alice', homeDir: '/home/alice', cpuCores: 4, totalMemory: 8 * 1024 * 1024 * 1024 });
    expect(html).toContain('alice');
  });

  it('should show arch and cores', () => {
    const html = buildUserPopover({ hostname: 'host', platform: 'linux', arch: 'x64', release: '1.0', user: 'bob', homeDir: '/home/bob', cpuCores: 8, totalMemory: 16 * 1024 * 1024 * 1024 });
    expect(html).toContain('x64');
    expect(html).toContain('8 cores');
  });

  it('should handle null systemInfo with defaults', () => {
    const html = buildUserPopover(null);
    expect(html).toContain('user');
    expect(html).toContain('localhost');
  });

  it('should escape XSS in user field', () => {
    const html = buildUserPopover({ hostname: 'h', platform: 'l', arch: 'x64', release: '1', user: '<img src=x onerror=alert(1)>', homeDir: '/', cpuCores: 1, totalMemory: 0 });
    expect(html).not.toContain('<img src=x');
  });
});

describe('wireVolumePopover', () => {
  it('should attach input listener to slider', async () => {
    const { AudioService } = await import('../../services/AudioService');
    const popover = document.createElement('div');
    popover.innerHTML = `
      <input class="vol-slider" type="range" value="60" />
      <div class="vol-label">60%</div>
      <button class="vol-mute">Mute</button>
    `;
    wireVolumePopover(popover);
    const slider = expectElement(popover.querySelector<HTMLInputElement>('.vol-slider'));
    slider.value = '75';
    slider.dispatchEvent(new Event('input'));
    expect(AudioService.setVolume).toHaveBeenCalledWith(75);
  });

  it('should attach click listener to mute button', async () => {
    const { AudioService } = await import('../../services/AudioService');
    const popover = document.createElement('div');
    popover.innerHTML = `
      <input class="vol-slider" type="range" value="50" />
      <div class="vol-label">50%</div>
      <button class="vol-mute">Mute</button>
    `;
    wireVolumePopover(popover);
    const btn = expectElement(popover.querySelector<HTMLButtonElement>('.vol-mute'));
    btn.click();
    expect(AudioService.setEnabled).toHaveBeenCalled();
  });

  it('should not throw when popover has no slider/button', () => {
    const popover = document.createElement('div');
    expect(() => wireVolumePopover(popover)).not.toThrow();
  });
});
