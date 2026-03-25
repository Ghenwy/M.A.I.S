import type { Finding } from '../../domain/schemas/finding.js';

export interface McpQueryInput {
  readonly query: string;
  readonly ragName?: string;
}

export interface McpQueryOutput {
  readonly status: 'OK' | 'RAG_NOT_CONFIGURED' | 'RAG_NOT_FOUND' | 'ERROR';
  readonly findings?: readonly Finding[];
  readonly message?: string;
}

export interface McpToolPort {
  query(input: McpQueryInput): Promise<McpQueryOutput>;
}
