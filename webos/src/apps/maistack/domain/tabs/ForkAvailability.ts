// ForkAvailability.ts - whether the "New fork tab" control can be used right now.
//
// The control must not be offered while a session is being created or restored:
// until that settles the root tab has no session to fork from, and a click can
// only end in the NO_SESSION_TO_FORK inline error.

import { TabManager } from './TabManager';

export interface ForkAvailabilityInput {
  tabCount: number;
  sessionLoading: boolean;
}

export interface ForkAvailability {
  allowed: boolean;
  /** Tooltip for the control: what it does, or why it is unavailable. */
  hint: string;
}

export function resolveForkAvailability(input: ForkAvailabilityInput): ForkAvailability {
  const tabLimitReached = input.tabCount >= TabManager.MAX_TABS;
  if (tabLimitReached) {
    return { allowed: false, hint: `Maximum tabs reached (${TabManager.MAX_TABS})` };
  }
  if (input.sessionLoading) {
    return { allowed: false, hint: 'Loading session...' };
  }
  return { allowed: true, hint: `Fork conversation (max ${TabManager.MAX_TABS} tabs)` };
}
