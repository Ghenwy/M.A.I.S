// domain/tabs/ForkStrategy.ts - Fork strategy helpers (Issue #110)
// Pure functions — no framework deps.

import type { SendOptions } from '../providers/ProviderAdapter';

// Provider IDs that support CLI-level session forking via --fork-session.
const CLI_FORK_PROVIDERS = new Set(['claude-cli', 'zai-claude-cli']);

/** Returns true if the provider supports CLI-level --fork-session. */
export function isCliFork(providerId: string): boolean {
  return CLI_FORK_PROVIDERS.has(providerId);
}

/**
 * Build SendOptions for the first message in a CLI fork tab.
 * Sets resumeId (parent CLI session) and forkSession: true so the adapter
 * passes --fork-session to `claude`, getting a new session ID.
 */
export function buildForkSendOptions(
  parentClaudeSessionId: string | null,
  permissionMode: string,
): SendOptions {
  const opts: SendOptions = { permissionMode };
  if (parentClaudeSessionId) {
    opts.resumeId = parentClaudeSessionId;
    opts.forkSession = true;
  }
  return opts;
}
