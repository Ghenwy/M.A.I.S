import type { AgentDispatchPort, AgentInput, AgentOutput } from '../../ports/outbound/AgentDispatchPort.js';

/**
 * Stub adapter for AgentDispatchPort.
 * Real dispatch requires Claude Code CLI runtime.
 * Always mock this adapter in integration and acceptance tests.
 */
export class ClaudeAgentAdapter implements AgentDispatchPort {
  async dispatch(_input: AgentInput): Promise<AgentOutput> {
    throw new Error(
      'NOT_IMPLEMENTED: ClaudeAgentAdapter requires Claude Code CLI runtime. Mock in tests.',
    );
  }

  async dispatchParallel(_inputs: readonly AgentInput[]): Promise<readonly AgentOutput[]> {
    throw new Error(
      'NOT_IMPLEMENTED: ClaudeAgentAdapter requires Claude Code CLI runtime. Mock in tests.',
    );
  }
}
