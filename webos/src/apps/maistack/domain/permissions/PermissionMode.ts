// PermissionMode: pure domain module — zero infrastructure imports.
// Defines the 3 Claude CLI permission modes matching Shift+Tab cycle.

export type PermissionModeId = 'bypass' | 'acceptEdits' | 'plan';

export interface PermissionMode {
  id: PermissionModeId;
  label: string;
  description: string;
  icon: string;       // SVG indicator type: 'play' | 'pause'
  indicator: string;  // Terminal-style text indicator
}

// Shift+Tab cycle: bypass -> acceptEdits -> plan -> bypass
export const PERMISSION_MODES: PermissionMode[] = [
  {
    id: 'bypass',
    label: 'Bypass',
    description: 'Skip all permission checks',
    icon: 'play',
    indicator: 'bypass permissions on',
  },
  {
    id: 'acceptEdits',
    label: 'Accept Edits',
    description: 'Auto-accept file edits, prompt for bash/MCP',
    icon: 'play',
    indicator: 'accept edits on',
  },
  {
    id: 'plan',
    label: 'Plan',
    description: 'Read-only — no file writes or shell execution',
    icon: 'pause',
    indicator: 'plan mode on',
  },
];

/**
 * Returns the CLI flags for the given permission mode.
 * Unknown/legacy modes (ask, deny) fall back to bypass (safe default for MAIS+).
 */
export function getCliFlags(modeId: PermissionModeId | string): string[] {
  switch (modeId) {
    case 'bypass':
      return ['--dangerously-skip-permissions'];
    case 'acceptEdits':
      return ['--permission-mode', 'acceptEdits'];
    case 'plan':
      return ['--permission-mode', 'plan'];
    default:
      return ['--dangerously-skip-permissions'];  // safe fallback = bypass
  }
}

/**
 * Returns the default permission mode.
 * Must remain 'bypass' for backward compatibility with existing sessions.
 */
export function getDefaultMode(): PermissionModeId {
  return 'bypass';
}

/**
 * Cycle to next mode — replicates Shift+Tab behavior in Claude CLI.
 * bypass -> acceptEdits -> plan -> bypass
 */
export function getNextMode(current: PermissionModeId): PermissionModeId {
  const cycle: PermissionModeId[] = ['bypass', 'acceptEdits', 'plan'];
  const idx = cycle.indexOf(current);
  return cycle[(idx + 1) % cycle.length];
}
