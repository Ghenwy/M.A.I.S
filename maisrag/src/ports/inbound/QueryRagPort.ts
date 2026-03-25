import type { Finding } from '../../domain/schemas/finding.js';

export interface QueryRagInput {
  readonly query: string;
  readonly ragName?: string;
  readonly noCache?: boolean;
}

export interface QueryRagOutput {
  readonly findings: readonly Finding[];
  readonly routeType: 'fast' | 'skip2' | 'full';
  readonly stalenessTriggered: boolean;
}

export interface QueryRagPort {
  query(input: QueryRagInput): Promise<QueryRagOutput>;
}
