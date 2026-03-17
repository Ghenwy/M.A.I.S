// PermissionMode: pure domain module — zero infrastructure imports.
// Defines the 4 Claude CLI permission modes and their flag mappings.

export type PermissionModeId = 'bypass' | 'plan' | 'ask' | 'deny';

export interface PermissionMode {
  id: PermissionModeId;
  label: string;
  description: string;
  icon: string;
}

export const PERMISSION_MODES: PermissionMode[] = [
  {
    id: 'bypass',
    label: 'Bypass',
    description: 'Skip all permission checks',
    icon: 'lightning',
  },
  {
    id: 'plan',
    label: 'Plan Only',
    description: 'Read-only tools allowed',
    icon: 'list',
  },
  {
    id: 'ask',
    label: 'Ask',
    description: 'Claude CLI asks for each tool',
    icon: 'question',
  },
  {
    id: 'deny',
    label: 'Deny All',
    description: 'Deny all tool use',
    icon: 'ban',
  },
];

/**
 * Returns the CLI flags for the given permission mode.
 * Unknown modes return [] (safe fallback — no flags injected).
 */
export function getCliFlags(modeId: PermissionModeId | string): string[] {
  switch (modeId) {
    case 'bypass':
      return ['--dangerously-skip-permissions'];
    case 'plan':
      return ['--allowedTools', 'Read,Glob,Grep,WebSearch,WebFetch'];
    case 'ask':
      return [];
    case 'deny':
      return ['--permission-mode', 'deny'];
    default:
      return [];
  }
}

/**
 * Returns the default permission mode.
 * Must remain 'bypass' for backward compatibility with existing sessions.
 */
export function getDefaultMode(): PermissionModeId {
  return 'bypass';
}
