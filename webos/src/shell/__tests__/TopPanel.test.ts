// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { buildUserPopover, buildWifiPopover, buildVolumePopover } from '../TopPanelPopovers';

describe('TopPanel — popover XSS', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('should not contain unescaped HTML in user popover', () => {
    const maliciousInfo = {
      hostname: '<script>alert(1)</script>',
      platform: '<img src=x>',
      arch: '<b>x86</b>',
      release: '5.0',
      user: '<script>xss</script>',
      homeDir: '/home/test',
      cpuCores: 4,
      totalMemory: 8 * 1024 * 1024 * 1024,
    };

    const html = buildUserPopover(maliciousInfo);
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('&lt;b&gt;');
  });

  it('should not contain unescaped HTML in wifi popover', () => {
    const maliciousInfo = {
      hostname: '<script>alert(1)</script>',
      platform: '<img src=x>',
      arch: 'x86',
      release: '5.0',
      user: 'test',
      homeDir: '/home/test',
      cpuCores: 4,
      totalMemory: 8 * 1024 * 1024 * 1024,
    };

    const html = buildWifiPopover(maliciousInfo);
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('&lt;img');
  });

  it('should render volume popover safely', () => {
    const html = buildVolumePopover();
    expect(html).toBeTruthy();
    expect(html).toContain('Volume');
  });

  it('should handle null systemInfo gracefully', () => {
    const userHtml = buildUserPopover(null);
    expect(userHtml).toContain('user');
    expect(userHtml).toContain('localhost');

    const wifiHtml = buildWifiPopover(null);
    expect(wifiHtml).toContain('unknown');
  });
});
