import { escapeHtml } from '../utils/sanitize';
import { SettingsService } from '../services/SettingsService';
import { AudioService } from '../services/AudioService';

interface SystemInfo {
  hostname: string;
  platform: string;
  arch: string;
  release: string;
  user: string;
  homeDir: string;
  cpuCores: number;
  totalMemory: number;
}

export function buildWifiPopover(systemInfo: SystemInfo | null): string {
  const hostname = escapeHtml(systemInfo?.hostname || 'unknown');
  const platform = escapeHtml(systemInfo?.platform || 'unknown');
  return [
    '<div style="display:flex;flex-direction:column;gap:var(--os-space-3)">',
    '<div style="font-weight:var(--os-weight-semibold)">Network</div>',
    '<div style="display:flex;align-items:center;gap:var(--os-space-2)">',
    '<div style="width:8px;height:8px;border-radius:50%;background:var(--os-success)"></div>',
    '<span>Connected</span>',
    '</div>',
    `<div style="color:var(--os-text-secondary)">Host: ${hostname}</div>`,
    `<div style="color:var(--os-text-muted);font-size:var(--os-text-xs)">Platform: ${platform}</div>`,
    '</div>',
  ].join('');
}

export function buildVolumePopover(): string {
  const vol = SettingsService.getSync('soundVolume') ?? 50;
  const enabled = SettingsService.getSync('soundEnabled') ?? true;
  return [
    '<div style="display:flex;flex-direction:column;gap:var(--os-space-3);min-width:180px">',
    '<div style="font-weight:var(--os-weight-semibold)">Volume</div>',
    `<input type="range" min="0" max="100" value="${escapeHtml(String(vol))}" `,
    'class="vol-slider" ',
    'style="width:100%;accent-color:var(--os-accent);cursor:pointer" ',
    `aria-label="Volume slider" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${escapeHtml(String(vol))}" />`,
    `<div class="vol-label" style="color:var(--os-text-muted);font-size:var(--os-text-xs);text-align:center">${escapeHtml(String(vol))}%</div>`,
    `<button class="vol-mute" style="background:var(--os-accent-subtle);border:1px solid var(--os-border-default);border-radius:var(--os-radius-sm);padding:4px 8px;color:var(--os-text-primary);font-family:var(--os-font-ui);font-size:var(--os-text-xs);cursor:pointer">${enabled ? 'Mute' : 'Unmute'}</button>`,
    '</div>',
  ].join('');
}

export function buildNotificationsPopover(bellIconSvg: string): string {
  return [
    '<div style="display:flex;flex-direction:column;align-items:center;gap:var(--os-space-3);min-width:180px;padding:var(--os-space-4) 0">',
    '<div style="width:32px;height:32px;color:var(--os-text-muted)">' + bellIconSvg + '</div>',
    '<div style="color:var(--os-text-secondary)">No notifications</div>',
    '</div>',
  ].join('');
}

export function buildUserPopover(systemInfo: SystemInfo | null): string {
  const user = escapeHtml(systemInfo?.user || 'user');
  const hostname = escapeHtml(systemInfo?.hostname || 'localhost');
  const arch = escapeHtml(systemInfo?.arch || 'unknown');
  const cores = escapeHtml(String(systemInfo?.cpuCores || '?'));
  const memGB = systemInfo ? Math.round(systemInfo.totalMemory / (1024 * 1024 * 1024)) : '?';
  const memGBEscaped = escapeHtml(String(memGB));
  const initial = escapeHtml((systemInfo?.user || 'user').charAt(0).toUpperCase());

  return [
    '<div style="display:flex;flex-direction:column;gap:var(--os-space-3);min-width:200px">',
    '<div style="display:flex;align-items:center;gap:var(--os-space-3)">',
    `<div style="width:32px;height:32px;border-radius:50%;background:var(--os-accent);display:flex;align-items:center;justify-content:center;color:var(--os-text-inverse);font-weight:var(--os-weight-bold)">${initial}</div>`,
    '<div>',
    `<div style="font-weight:var(--os-weight-semibold)">${user}</div>`,
    `<div style="color:var(--os-text-muted);font-size:var(--os-text-xs)">${user}@${hostname}</div>`,
    '</div>',
    '</div>',
    `<div style="color:var(--os-text-secondary);font-size:var(--os-text-xs)">${arch} | ${cores} cores | ${memGBEscaped} GB RAM</div>`,
    '<div style="border-top:1px solid var(--os-border-subtle);padding-top:var(--os-space-2);color:var(--os-text-secondary);font-size:var(--os-text-xs)">MAIS WebOS v1.0.0</div>',
    '</div>',
  ].join('');
}

export function wireVolumePopover(popover: HTMLElement): void {
  const slider = popover.querySelector<HTMLInputElement>('.vol-slider');
  const label = popover.querySelector<HTMLElement>('.vol-label');
  const muteBtn = popover.querySelector<HTMLButtonElement>('.vol-mute');

  if (slider) {
    slider.addEventListener('input', () => {
      const v = parseInt(slider.value, 10);
      if (label) label.textContent = `${v}%`;
      AudioService.setVolume(v);
    });
  }
  if (muteBtn) {
    muteBtn.addEventListener('click', () => {
      const nowEnabled = !AudioService.getEnabled();
      AudioService.setEnabled(nowEnabled);
      muteBtn.textContent = nowEnabled ? 'Mute' : 'Unmute';
    });
  }
}
