// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';

global.fetch = vi.fn().mockResolvedValue({
  json: () => Promise.resolve({ ok: false }),
}) as any;

describe('TopPanel — popover XSS', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('should not contain unescaped HTML in popover content', async () => {
    const { TopPanel } = await import('../TopPanel');

    const parent = document.createElement('div');
    document.body.appendChild(parent);

    const bus = {
      emit: vi.fn(),
      on: vi.fn(),
      off: vi.fn(),
    };

    const panel = new TopPanel(parent, bus as any);

    // Set malicious systemInfo to test escaping
    (panel as any).systemInfo = {
      hostname: '<script>alert(1)</script>',
      platform: '<img src=x>',
      arch: '<b>x86</b>',
      user: '<script>xss</script>',
      cpuCores: 4,
      totalMemory: 8 * 1024 * 1024 * 1024,
    };

    const userHtml = (panel as any).buildUserPopover();
    expect(userHtml).not.toContain('<script>');
    expect(userHtml).toContain('&lt;script&gt;');
    expect(userHtml).toContain('&lt;b&gt;');

    const wifiHtml = (panel as any).buildWifiPopover();
    expect(wifiHtml).not.toContain('<script>');
    expect(wifiHtml).toContain('&lt;script&gt;');
    expect(wifiHtml).toContain('&lt;img');

    const volHtml = (panel as any).buildVolumePopover();
    expect(volHtml).toBeTruthy();

    panel.destroy();
    parent.remove();
  });
});
