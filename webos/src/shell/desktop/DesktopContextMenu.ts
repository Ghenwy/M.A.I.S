/**
 * Desktop Context Menu - Context menu logic for desktop background and icons
 * @module shell/desktop
 */

import type { ContextMenuItem } from '../../components/ContextMenu.svelte';

export interface BackgroundMenuOptions {
  canCopy?: boolean;
  canCut?: boolean;
  canPaste?: boolean;
}

export interface TextMenuOptions {
  editable: boolean;
  hasSelection: boolean;
  canPaste: boolean;
  canSelectAll: boolean;
  canUndo?: boolean;
  canRedo?: boolean;
  readOnly?: boolean;
}

/**
 * Get context menu items for desktop background (empty space)
 */
export function getBackgroundMenuItems(options: BackgroundMenuOptions = {}): ContextMenuItem[] {
  const {
    canCopy = false,
    canCut = false,
    canPaste = false,
  } = options;

  return [
    { label: 'Cut', action: 'cut', icon: '\u{2702}', shortcut: 'Ctrl+X', disabled: !canCut },
    { label: 'Copy', action: 'copy', icon: '\u{2398}', shortcut: 'Ctrl+C', disabled: !canCopy },
    { label: 'Paste', action: 'paste', icon: '\u{1F4CB}', shortcut: 'Ctrl+V', disabled: !canPaste },
    { divider: true },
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
    { label: 'Rename', action: 'rename', icon: '\u{270F}', shortcut: 'F2' },
  ];

  if (hasCustomPosition) {
    items.push({ divider: true });
    items.push({ label: 'Reset Position', action: 'reset-position', icon: '\u{21A9}' });
  }

  items.push({ divider: true });
  items.push({ label: 'Copy Path', action: 'copy-path', icon: '\u{2398}', shortcut: 'Ctrl+C' });
  items.push({ label: 'Copy Full Path', action: 'copy-full-path', icon: '\u{1F4CB}' });
  items.push({ divider: true });
  items.push({ label: 'Remove from Desktop', action: 'delete', icon: '\u{1F5D1}', shortcut: 'Del' });
  items.push({ label: 'Properties', action: 'properties', icon: '\u{2139}' });

  return items;
}

/**
 * Get context menu items for text selections / editable controls.
 */
export function getTextMenuItems(options: TextMenuOptions): ContextMenuItem[] {
  const {
    editable,
    hasSelection,
    canPaste,
    canSelectAll,
    canUndo = editable,
    canRedo = editable,
    readOnly = false,
  } = options;

  const canMutate = editable && !readOnly;

  return [
    { label: 'Undo', action: 'undo', icon: '\u{21A9}', shortcut: 'Ctrl+Z', disabled: !canUndo || !canMutate },
    { label: 'Redo', action: 'redo', icon: '\u{21AA}', shortcut: 'Ctrl+Y', disabled: !canRedo || !canMutate },
    { divider: true },
    { label: 'Cut', action: 'cut', icon: '\u{2702}', shortcut: 'Ctrl+X', disabled: !canMutate || !hasSelection },
    { label: 'Copy', action: 'copy', icon: '\u{2398}', shortcut: 'Ctrl+C', disabled: !hasSelection },
    { label: 'Paste', action: 'paste', icon: '\u{1F4CB}', shortcut: 'Ctrl+V', disabled: !canMutate || !canPaste },
    { label: 'Delete', action: 'delete-text', icon: '\u{232B}', disabled: !canMutate || !hasSelection },
    { divider: true },
    { label: 'Select All', action: 'select-all', icon: '\u{25A3}', shortcut: 'Ctrl+A', disabled: !canSelectAll },
  ];
}
