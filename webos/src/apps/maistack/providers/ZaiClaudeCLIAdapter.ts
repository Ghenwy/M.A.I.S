// ZaiClaudeCLIAdapter: PORT-001 adapter for Z.AI routed via Claude CLI (OAuth).
// Delegates all send/cancel/healthCheck to ClaudeCLIAdapter — Z.AI routing is
// transparent via settings.local.json env var patching done on provider Save.
// Full project context (CLAUDE.md, memory, agents, rules) is preserved via OAuth.

import { ClaudeCLIAdapter } from './ClaudeCLIAdapter';
import type { ProviderAdapter, SendOptions, StreamChunk, HealthStatus } from '../domain/providers/ProviderAdapter';

export class ZaiClaudeCLIAdapter implements ProviderAdapter {
  readonly id = 'zai-claude-cli';
  readonly name = 'Z.AI Claude Code GLM';

  private delegate = new ClaudeCLIAdapter();

  send(message: string, conversationId: string, opts?: SendOptions): AsyncIterable<StreamChunk> {
    return this.delegate.send(message, conversationId, opts);
  }

  healthCheck(): Promise<HealthStatus> {
    return this.delegate.healthCheck();
  }

  cancel(conversationId: string): void {
    this.delegate.cancel(conversationId);
  }
}
