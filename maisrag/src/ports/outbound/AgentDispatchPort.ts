export type AgentRole = 'analyst' | 'verifier' | 'updater' | 'explorer' | 'validator';

export interface AgentInput {
  readonly role: AgentRole;
  readonly context: Record<string, unknown>;
  readonly timeoutMs?: number;
}

export interface AgentOutput {
  readonly success: boolean;
  readonly result: Record<string, unknown>;
  readonly agentRole: AgentRole;
}

export interface AgentDispatchPort {
  dispatch(input: AgentInput): Promise<AgentOutput>;
  dispatchParallel(inputs: readonly AgentInput[]): Promise<readonly AgentOutput[]>;
}
