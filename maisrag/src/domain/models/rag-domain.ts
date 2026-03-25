import type { Level1 } from '../schemas/level-1.js';

export type RagDomain = Level1;

export function createRagDomain(
  domain: string,
  sourcePath: string,
  summary: string,
  lastVerified: string,
  parent: string,
): RagDomain {
  return {
    rag_meta: {
      rag_version: '1.0.0',
      level: 1,
      parent,
      last_verified: lastVerified,
    },
    domain,
    source_path: sourcePath,
    summary,
  };
}
