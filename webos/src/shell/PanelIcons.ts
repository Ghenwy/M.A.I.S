import { sanitizeSvg } from '../services/SanitizerService';

/**
 * PanelIcons — Static SVG icon constants for top panel.
 * Centralizes icon definitions to avoid duplication.
 */
export class PanelIcons {
  static readonly LAUNCHER = '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="6" cy="6" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="6" cy="12" r="2"/><circle cx="18" cy="12" r="2"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/></svg>';

  static readonly WIFI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12.55a11 11 0 0 1 14.08 0M1.42 9a16 16 0 0 1 21.16 0M8.53 16.11a6 6 0 0 1 6.94 0"/></svg>';

  static readonly VOLUME = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>';

  static readonly BELL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>';
}

/**
 * IconButton factory — Creates standardized icon buttons for the panel.
 */
export function createIconButton(icon: string, label: string, onClick?: () => void): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.innerHTML = sanitizeSvg(icon);
  btn.style.cssText = [
    'background: transparent',
    'border: none',
    'width: 18px',
    'height: 18px',
    'display: flex',
    'align-items: center',
    'justify-content: center',
    'color: var(--os-text-primary)',
    'cursor: pointer',
    'padding: 0',
    'transition: opacity var(--os-dur-fast) var(--os-ease-default)',
  ].join(';');
  btn.setAttribute('aria-label', label);
  btn.addEventListener('mouseenter', () => btn.style.opacity = '0.7');
  btn.addEventListener('mouseleave', () => btn.style.opacity = '1');
  if (onClick) btn.addEventListener('click', onClick);
  return btn;
}

/**
 * AvatarCircle factory — Creates the user avatar circle.
 */
export function createAvatarCircle(initial: string = 'U'): HTMLElement {
  const avatar = document.createElement('div');
  avatar.style.cssText = [
    'width: 20px',
    'height: 20px',
    'border-radius: var(--os-radius-full)',
    'background: var(--os-accent)',
    'display: flex',
    'align-items: center',
    'justify-content: center',
    'color: var(--os-text-inverse)',
    'font-size: 10px',
    'font-weight: var(--os-weight-bold)',
    'cursor: default',
  ].join(';');
  avatar.textContent = initial;
  return avatar;
}
