import { z } from 'zod';

export const RagMetaL0Schema = z.object({
  rag_version: z.string(),
  level: z.literal(0),
  generated_at: z.string(),
  last_verified: z.string(),
  project_name: z.string(),
  staleness_hours: z.number().int().positive().optional(),
});

export const BasePathsSchema = z.object({
  aliases: z.record(z.string(), z.string()).optional(),
  absolute_fallback: z.string().optional(),
});

export const DomainRefSchema = z.object({
  name: z.string(),
  path: z.string(),
  index: z.string(),
  source_path: z.string(),
  summary: z.string().min(1),
  last_verified: z.string(),
  staleness_hours: z.number().int().positive().optional(),
});

export const Level0Schema = z.object({
  rag_meta: RagMetaL0Schema,
  base_paths: BasePathsSchema.optional(),
  domains: z.array(DomainRefSchema),
  passive_dirs: z.array(z.string()).optional(),
});

export type Level0 = z.infer<typeof Level0Schema>;
export type DomainRef = z.infer<typeof DomainRefSchema>;
export type RagMetaL0 = z.infer<typeof RagMetaL0Schema>;
