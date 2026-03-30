import type { Level0 } from '../schemas/level-0.js';

export type RagIndex = Level0;

export function createRagIndex(
  projectName: string,
  generatedAt: string,
): RagIndex {
  return {
    rag_meta: {
      rag_version: '1.0.0',
      level: 0,
      generated_at: generatedAt,
      last_verified: generatedAt,
      project_name: projectName,
    },
    domains: [],
  };
}
