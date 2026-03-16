/**
 * Desktop Context Menu - Context menu logic for desktop background and icons
 * @module shell/desktop
 */

import type { ContextMenuItem } from '../../components/ContextMenu.svelte';

/**
 * Get context menu items for desktop background (empty space)
 */
export function getBackgroundMenuItems(): ContextMenuItem[] {
  return [
    { label: 'New File', action: 'new-file', icon: '\u{1F4C7}' },
    { label: 'New Folder', action: 'new-folder', icon: '\u{1F4C1}' },
    { divider: true },
    { label: 'Organize Icons', action: 'organize', icon: '\u{229E}' },
    { label: 'Refresh', action: 'refresh', icon: '\u{21BB}', shortcut: 'F5' },
    { divider: true },
    { label: 'Display Settings', action: 'display-settings', icon: '\u{2699}' },
  ];
}

/**
 * Get context menu items for a specific desktop icon
 */
export function getIconMenuItems(_appId: string, hasCustomPosition: boolean): ContextMenuItem[] {
  const items: ContextMenuItem[] = [
    { label: 'Open', action: 'open', icon: '\u{25B6}', shortcut: 'Enter' },
    { divider: true },
    { label: 'Copy Path', action: 'copy-path', icon: '\u{1F4CB}', shortcut: 'Ctrl+C' },
    { label: 'Copy Full Path', action: 'copy-full-path', icon: '\u{1F4CB}' },
    { divider: true },
  ];

  if (hasCustomPosition) {
    items.push({ label: 'Reset Position', action: 'reset-position', icon: '\u{21A9}' });
    items.push({ divider: true });
  }

  items.push({ label: 'Rename', action: 'rename', icon: '\u{270F}', shortcut: 'F2' });
  items.push({ label: 'Remove from Desktop', action: 'delete', icon: '\u{1F5D1}', shortcut: 'Del' });
  items.push({ divider: true });
  items.push({ label: 'Properties', action: 'properties', icon: '\u{2139}' });

  return items;
}
