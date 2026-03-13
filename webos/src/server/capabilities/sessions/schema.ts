export interface SessionIntelligence {
  sessionId: string;
  sessionAgeMs: number;
  sessionMessages: number;
  userTurns: number;
  assistantTurns: number;
  memory: {
    agentEntries: number;
    frameworkEntries: number;
    maisPositive: number;
    maisNegative: number;
  };
  resolvedAt: string;
}
