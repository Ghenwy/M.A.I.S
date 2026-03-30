// Fake Dock.ts for testing -- 40 lines
export interface AppDef {
  id: string;
  label: string;
  icon: string;
}

export const BUILT_IN_APPS: AppDef[] = [
  { id: 'terminal', label: 'Terminal', icon: 'terminal-icon' },
  { id: 'filemanager', label: 'Files', icon: 'folder-icon' },
  { id: 'browser', label: 'Browser', icon: 'browser-icon' },
  { id: 'settings', label: 'Settings', icon: 'gear-icon' },
  { id: 'editor', label: 'Editor', icon: 'edit-icon' },
  { id: 'calculator', label: 'Calculator', icon: 'calc-icon' },
  { id: 'notes', label: 'Notes', icon: 'notes-icon' },
];

export const ICON_SVG: Record<string, string> = {
  'terminal-icon': '<svg/>',
  'folder-icon': '<svg/>',
  'browser-icon': '<svg/>',
  'gear-icon': '<svg/>',
  'edit-icon': '<svg/>',
  'calc-icon': '<svg/>',
  'notes-icon': '<svg/>',
};

export class DockController {
  private activeApp: string | null = null;
  setActive(id: string): void { this.activeApp = id; }
  getActive(): string | null { return this.activeApp; }
}
// line 34
// line 35
// line 36
// line 37
// line 38
// line 39
