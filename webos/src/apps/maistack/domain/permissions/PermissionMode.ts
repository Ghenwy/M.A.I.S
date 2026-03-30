// PermissionMode: pure domain module — zero infrastructure imports.
// Defines the 4 Claude CLI permission modes matching the cycling selector.

export type PermissionModeId = 'bypass' | 'acceptEdits' | 'plan' | 'default';

export interface PermissionMode {
  id: PermissionModeId;
  label: string;
  description: string;
  icon: string;       // SVG indicator type: 'play' | 'pause' | 'shield'
  indicator: string;  // Terminal-style text indicator
}

// Click cycle: bypass -> acceptEdits -> plan -> default -> bypass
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
    description: 'Plan mode — Claude proposes changes before executing',
    icon: 'pause',
    indicator: 'plan mode on',
  },
  {
    id: 'default',
    label: 'Ask',
    description: 'Standard mode: prompt before each operation',
    icon: 'shield',
    indicator: 'ask before execute',
  },
];

const VALID_PERMISSION_MODES = new Set<PermissionModeId>([
  'bypass',
  'acceptEdits',
  'plan',
  'default',
]);

/**
 * Normalize persisted/legacy permission modes into the supported safe set.
 * Unknown values degrade to the standard ask/default mode instead of bypass.
 */
export function normalizePermissionMode(modeId: string | undefined | null): PermissionModeId {
  if (!modeId) {
    return getDefaultMode();
  }

  if (modeId === 'ask' || modeId === 'deny') {
    return 'default';
  }

  if (VALID_PERMISSION_MODES.has(modeId as PermissionModeId)) {
    return modeId as PermissionModeId;
  }

  return 'default';
}

/**
 * Returns the CLI flags for the given permission mode.
 * Plan mode stays in safe ask/default mode and relies on EnterPlanMode/ExitPlanMode
 * prompts for the higher-level planning workflow.
 */
export function getCliFlags(modeId: PermissionModeId | string): string[] {
  switch (normalizePermissionMode(modeId)) {
    case 'bypass':
      return ['--dangerously-skip-permissions'];
    case 'acceptEdits':
      return ['--permission-mode', 'acceptEdits'];
    case 'plan':
      return ['--permission-mode', 'default'];
    case 'default':
      return ['--permission-mode', 'default'];
  }
}

/**
 * Returns the default permission mode.
 */
export function getDefaultMode(): PermissionModeId {
  return 'default';
}

/**
 * Cycle to next mode — bypass -> acceptEdits -> plan -> default -> bypass
 */
export function getNextMode(current: PermissionModeId): PermissionModeId {
  const cycle: PermissionModeId[] = ['bypass', 'acceptEdits', 'plan', 'default'];
  const idx = cycle.indexOf(current);
  return cycle[(idx + 1) % cycle.length];
}

/**
 * Returns the --append-system-prompt instruction to trigger EnterPlanMode.
 * Injected once when transitioning INTO plan mode.
 */
export function getPlanModePrompt(): string {
  return 'PLAN MODE: Call the EnterPlanMode tool before processing this message. Present your analysis and proposed changes as a plan. Do not execute any file modifications or shell commands until the user approves the plan and you call ExitPlanMode.';
}

/**
 * Returns the --append-system-prompt instruction to trigger ExitPlanMode.
 * Injected once when transitioning OUT OF plan mode.
 */
export function getExitPlanModePrompt(): string {
  return 'EXIT PLAN MODE: The user has switched out of plan mode. Call the ExitPlanMode tool now, then proceed normally with the message.';
}

/**
 * Detects whether a plan mode transition is occurring.
 * Returns 'enter' when switching into plan, 'exit' when leaving plan, null otherwise.
 * Both params accept string to handle legacy/stored values safely.
 */
export function needsPlanModeTransition(
  prev: string | undefined,
  current: string,
): 'enter' | 'exit' | null {
  const enteringPlan = current === 'plan' && prev !== 'plan';
  if (enteringPlan) return 'enter';

  const exitingPlan = prev === 'plan' && current !== 'plan';
  if (exitingPlan) return 'exit';

  return null;
}
